// Included by BookNook.m. AVPlayer opens local media asynchronously.
#if __has_include(<UIKit/UIKit.h>)
#import <AVFoundation/AVFoundation.h>
#import <AVFAudio/AVFAudio.h>
#import <MediaPlayer/MediaPlayer.h>
#import <PDFKit/PDFKit.h>
#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>
#else
#import "MediaAPI.h"
#endif
typedef void (^MediaReply)(id, NSString *);
static NSString *jsonString(id value) {
    NSData *data = [NSJSONSerialization dataWithJSONObject:value options:0 error:0];
    return [[NSString alloc] initWithData:data encoding:4];
}
static double now(void) { return [NSDate date].timeIntervalSince1970; }
static NSUserDefaults *prefs(void) { return [NSUserDefaults standardUserDefaults]; }
static NSURL *documents(void) {
    return [[NSURL fileURLWithPath:NSHomeDirectory() isDirectory:YES] URLByAppendingPathComponent:@"Documents" isDirectory:YES];
}
// Only opaque identifiers created by this picker can resolve to files. Never trust paths in backups.
static NSString *filePref(NSString *key) { return [@"attachment-" stringByAppendingString:key]; }
static NSURL *mediaURL(NSString *key) {
    if (![key isKindOfClass:[NSString class]]) return nil;
    NSString *name = [prefs() objectForKey:filePref(key)];
    return name ? [documents() URLByAppendingPathComponent:name] : nil;
}
// Keep the PDF and its folio separate so the native curl never flips the
// controls. The navigation bar floats over the sheet without resizing it.
@interface PageNavigation : UINavigationController
@end
@implementation PageNavigation
- (BOOL)prefersStatusBarHidden { return YES; }
- (BOOL)prefersHomeIndicatorAutoHidden { return YES; }
@end

@interface PageReader : UIViewController
@property(nonatomic,strong) PDFView *page;
@property(nonatomic,strong) UILabel *folio;
- (void)toggleTools;
@end
@implementation PageReader
- (void)toggleTools {
    UINavigationController *nav=self.navigationController;
    [nav setNavigationBarHidden:!nav.navigationBarHidden animated:!UIAccessibilityIsReduceMotionEnabled()];
}
- (void)viewDidLayoutSubviews {
    [super viewDidLayoutSubviews];
    UIEdgeInsets safe=self.view.safeAreaInsets;
    double w=self.view.bounds.size.width,h=self.view.bounds.size.height;
    double bottom=safe.bottom>12?safe.bottom-12:0;
    double top=safe.top;
    if(!self.navigationController.navigationBarHidden) {
        top=self.navigationController.view.safeAreaInsets.top;
    }
    double height=h-top-bottom-40;
    if(height<=0 || w<=safe.left+safe.right)return;
    self.page.frame=(CGRect){{safe.left,top},{w-safe.left-safe.right,height}};
    self.folio.frame=(CGRect){{0,h-bottom-40},{w,40}};
}
@end

@interface NookMedia : NSObject <UIDocumentPickerDelegate>
@property(nonatomic,copy) MediaReply pickerReply, pdfReply;
@property(nonatomic,strong) NSFileHandle *output;
@property(nonatomic,strong) NSURL *destination;
@property(nonatomic,copy) NSString *incoming;
@property(nonatomic) BOOL interrupted;
@property(nonatomic,strong) AVPlayer *audio;
@property(nonatomic) double pending, length, timeout, seekUntil;
@property(nonatomic) BOOL autoplay, registered, sessionActive;
@property(nonatomic,strong) NSArray *queue;
@property(nonatomic,copy) NSString *title, *problem;
@property(nonatomic) NSInteger index;
@property(nonatomic) double speed, deadline, listenWarmup, readWarmup;
@property(nonatomic,strong) NSTimer *sleepTimer;
@property(nonatomic,strong) NSTimer *timer;
@property(nonatomic,strong) PDFView *pdf;
@property(nonatomic,strong) PageReader *reader;
@property(nonatomic,copy) NSString *pdfKey, *readingKey;
@property(nonatomic,strong) NSTimer *pageTimer;
@property(nonatomic) double lastListen, lastPosition, lastRead, lastTouch;
@property(nonatomic) BOOL inactive;
@end
@implementation NookMedia
#include "Time.h"
- (void)documentPickerWasCancelled:(UIDocumentPickerViewController *)picker {
    if(self.pickerReply) self.pickerReply(@"[]",nil);
    self.pickerReply=nil;
}
- (void)documentPicker:(UIDocumentPickerViewController *)picker didPickDocumentsAtURLs:(NSArray *)urls {
    NSMutableArray *items=[NSMutableArray array];
    NSFileManager *fm=[NSFileManager defaultManager];
    BOOL failed=NO;
    for(NSUInteger j=0;j<urls.count;j++){
        NSURL *src=urls[j];
        NSString *ext=src.pathExtension.lowercaseString;
        if(![@[@"epub",@"pdf",@"mp3",@"m4b",@"m4a",@"aac",@"wav"] containsObject:ext]){ failed=YES;break; }
        NSString *key=[NSUUID UUID].UUIDString;
        NSString *filename=[[key stringByAppendingString:@"."] stringByAppendingString:ext];
        NSURL *dest=[documents() URLByAppendingPathComponent:filename];
        NSNumber *size=[fm attributesOfItemAtPath:src.path error:0][NSFileSize];
        if(!size.integerValue || ![fm moveItemAtURL:src toURL:dest error:0]){ failed=YES;break; }
        [prefs() setObject:filename forKey:filePref(key)];
        [items addObject:@{@"key":key,@"name":src.lastPathComponent,@"size":size}];
    }
    if(failed){
        for(NSUInteger j=0;j<items.count;j++){
            NSString *key=items[j][@"key"];
            [fm removeItemAtURL:mediaURL(key) error:0];
            [prefs() removeObjectForKey:filePref(key)];
        }
    }
    if(self.pickerReply) self.pickerReply(failed?nil:jsonString(items),failed?@"Choose supported files and check available storage.":nil);
    self.pickerReply=nil;
}
- (void)pageChanged:(NSNotification *)sender {
    if(!self.pdf.currentPage || !self.pdfKey)return;
    [self samplePage:nil];
    self.lastTouch=now();
    NSUInteger page=[self.pdf.document indexForPage:self.pdf.currentPage];
    if(page>=self.pdf.document.pageCount)return;
    [prefs() setObject:@(page) forKey:self.pdfKey];
    self.reader.folio.text=@(page+1).stringValue;
    self.reader.title=[[@(page+1).stringValue stringByAppendingString:@" / "] stringByAppendingString:@(self.pdf.document.pageCount).stringValue];
}
- (void)turnPDF:(UISwipeGestureRecognizer *)swipe {
    if(!self.pdf.currentPage || self.pdf.scaleFactor>self.pdf.scaleFactorForSizeToFit*1.04)return;
    BOOL next=swipe.direction==2;
    NSInteger i=(NSInteger)[self.pdf.document indexForPage:self.pdf.currentPage]+(next?1:-1);
    if(i<0 || (NSUInteger)i>=self.pdf.document.pageCount)return;
    PDFPage *page=[self.pdf.document pageAtIndex:i];
    if(UIAccessibilityIsReduceMotionEnabled()){[self.pdf goToPage:page];return;}
    [UIView transitionWithView:self.pdf duration:0.46 options:(next?3UL:4UL)<<20 animations:^{
        [self.pdf goToPage:page];
    } completion:nil];
}
- (void)jumpPDF {
    UIAlertController *alert=[UIAlertController alertControllerWithTitle:@"Go to page" message:self.reader.title preferredStyle:1];
    [alert addTextFieldWithConfigurationHandler:^(UITextField *field){field.keyboardType=4;}];
    UITextField *field=alert.textFields[0];
    [alert addAction:[UIAlertAction actionWithTitle:@"Cancel" style:1 handler:nil]];
    [alert addAction:[UIAlertAction actionWithTitle:@"Go" style:0 handler:^(UIAlertAction *action){
        NSInteger page=field.text.integerValue;
        if(page>0 && (NSUInteger)page<=self.pdf.document.pageCount)[self.pdf goToPage:[self.pdf.document pageAtIndex:page-1]];
    }]];
    [self.reader presentViewController:alert animated:YES completion:nil];
}
- (void)pdfNotes { [self closePDF:YES]; }
- (void)finishPDF { [self closePDF:NO]; }
- (void)closePDF:(BOOL)notes {
    [self pageChanged:nil];
    [self.pageTimer invalidate];self.pageTimer=nil;self.readingKey=nil;self.lastRead=0;self.readWarmup=0;
    [[NSNotificationCenter defaultCenter] removeObserver:self name:PDFViewPageChangedNotification object:self.pdf];
    MediaReply callback=self.pdfReply;self.pdfReply=nil;
    NSString *result=jsonString(@{@"index":[prefs() objectForKey:self.pdfKey]?:@((NSInteger)0),@"count":@(self.pdf.document.pageCount),@"notes":@(notes),@"quote":self.pdf.currentSelection.string?:@""});
    [self.reader dismissViewControllerAnimated:YES completion:^{if(callback)callback(result,nil);}];
    self.pdf=nil; self.reader=nil; self.pdfKey=nil;
}
- (double)position {
    if(!self.audio || !self.length)return 0;
    if(self.seekUntil>now())return self.pending;
    double value=CMTimeGetSeconds(self.audio.currentTime);
    return __builtin_isfinite(value)&&value>0?value:0;
}
- (void)publish {
    if(!self.registered)return;
    @try {
        [MPNowPlayingInfoCenter defaultCenter].nowPlayingInfo=self.audio && self.length>0?@{
            MPMediaItemPropertyTitle:self.title?:@"Books & Paws",
            MPMediaItemPropertyPlaybackDuration:@(self.length),
            MPNowPlayingInfoPropertyElapsedPlaybackTime:@([self position]),
            MPNowPlayingInfoPropertyPlaybackRate:@(self.audio.rate>0?self.speed:0.0)
        }:nil;
    } @catch(id exception) { /* Playback can continue without lock-screen metadata. */ }
}
- (NSString *)progressKey { return [@"listen-" stringByAppendingString:self.queue[0]]; }
- (void)checkpoint {
    if(self.audio && self.length && self.queue.count && now()>self.seekUntil)
        [prefs() setObject:@{@"index":@(self.index),@"time":@([self position]),@"speed":@(self.speed),@"duration":@(self.length)} forKey:[self progressKey]];
}
- (void)pause {
    [self sampleAudio];[self samplePage:nil];self.lastListen=0;self.listenWarmup=0;
    [self.audio pause];self.autoplay=NO;
    [self checkpoint];[self publish];
    if(self.sessionActive){
        self.sessionActive=NO;
        [[AVAudioSession sharedInstance] setActive:NO withOptions:1 error:0];
    }
}
// Keep the cutoff independent of the current AVPlayer item and WebKit lifecycle.
- (void)armSleep:(double)deadline {
    [self.sleepTimer invalidate];self.sleepTimer=nil;
    self.deadline=deadline>0 && __builtin_isfinite(deadline)?deadline:0;
    if(!self.deadline)return;
    double delay=self.deadline-now();
    if(delay<=0){
        self.deadline=0;self.interrupted=NO;
        [self pause];return;
    }
#if __has_include(<UIKit/UIKit.h>)
    self.sleepTimer=[NSTimer timerWithTimeInterval:delay target:self selector:@selector(sleepDue:) userInfo:nil repeats:NO];
    [[NSRunLoop mainRunLoop] addTimer:self.sleepTimer forMode:NSRunLoopCommonModes];
#else
    self.sleepTimer=[NSTimer scheduledTimerWithTimeInterval:delay target:self selector:@selector(sleepDue:) userInfo:nil repeats:NO];
#endif
}
- (void)sleepDue:(NSTimer *)timer {
    if(timer==self.sleepTimer)[self armSleep:self.deadline];
}
- (BOOL)expired {
    if(!self.deadline || self.deadline>now())return NO;
    [self armSleep:self.deadline];return YES;
}
- (void)start {
    if([self expired])return;
    if(!self.audio || !self.length)return;
    AVAudioSession *session=[AVAudioSession sharedInstance];
    if(![session setCategory:AVAudioSessionCategoryPlayback error:0] ||
       ![session setActive:YES error:0]){
        self.problem=@"Cannot start audio. Check the selected output and try again.";return;
    }
    self.sessionActive=YES;
    if(!self.registered){
        @try { [self controls:YES];self.registered=YES; }
        @catch(id exception){ self.registered=NO; }
    }
    self.problem=nil;
    [self samplePage:nil];self.readWarmup=0;self.lastPosition=[self position];self.lastListen=now();
    self.audio.rate=(float)self.speed;
    [self publish];
}
- (void)seek:(double)t {
    if(!self.length || !__builtin_isfinite(t))return;
    t=t<0?0:t>self.length?self.length:t;
    CMTime zero=CMTimeMakeWithSeconds(0,600);
    [self sampleAudio];self.lastPosition=t;
    self.pending=t;self.seekUntil=now()+0.45;
    [self.audio seekToTime:CMTimeMakeWithSeconds(t,600) toleranceBefore:zero toleranceAfter:zero];
    [prefs() setObject:@{@"index":@(self.index),@"time":@(t),@"speed":@(self.speed),@"duration":@(self.length)} forKey:[self progressKey]];
}
- (void)releaseTrack {
    [self sampleAudio];self.lastListen=0;
    [self.timer invalidate];self.timer=nil;
    [self.audio pause];
    if(self.audio){
        NSNotificationCenter *nc=[NSNotificationCenter defaultCenter];
        [nc removeObserver:self name:AVPlayerItemDidPlayToEndTimeNotification object:self.audio.currentItem];
        [nc removeObserver:self name:AVPlayerItemFailedToPlayToEndTimeNotification object:self.audio.currentItem];
    }
    self.audio=nil;self.length=0;self.autoplay=NO;
}
- (void)failTrack {
    [self pause];[self releaseTrack];[self publish];
    self.problem=@"Couldn’t open this recording. Check that it’s downloaded and DRM-free, then reattach it in Files.";
}
- (void)tick:(NSTimer *)timer {
    if(timer!=self.timer)return;
    @try {
        AVPlayerItem *item=self.audio.currentItem;
        if(!item||item.status==2){[self failTrack];return;}
        if(!self.length){
            if(now()>self.timeout){[self failTrack];return;}
            if(item.status!=1)return;
            double length=CMTimeGetSeconds(item.duration);
            if(!__builtin_isfinite(length)||length<=0)return;
            self.length=length;
            if(self.pending>0)[self seek:self.pending];
            [self.timer invalidate];
            self.timer=[NSTimer scheduledTimerWithTimeInterval:1 target:self selector:@selector(tick:) userInfo:nil repeats:YES];
            if(self.autoplay && (!self.deadline||self.deadline>now()))[self start];
            self.autoplay=NO;
            [self publish];
        }
        [self sampleAudio];
        if(![self expired] && self.audio.rate>0)[self checkpoint];
        if(self.seekUntil && now()>self.seekUntil){self.seekUntil=0;[self publish];}
    } @catch(id exception){[self failTrack];}
}
- (void)loadTrack:(NSInteger)i at:(double)t play:(BOOL)play {
    if(i<0 || (NSUInteger)i>=self.queue.count)return;
    [self checkpoint];[self releaseTrack];self.index=i;self.problem=nil;
    NSURL *url=mediaURL(self.queue[i]);
    if(!url||![[NSFileManager defaultManager] fileExistsAtPath:url.path]){[self failTrack];return;}
    self.pending=t;self.seekUntil=0;self.timeout=now()+30;self.autoplay=play;
    // Resolve duration and readiness asynchronously. No synchronous decoding on the WebKit bridge.
    self.audio=[AVPlayer playerWithURL:url];
    AVPlayerItem *item=self.audio.currentItem;
    if(!item){[self failTrack];return;}
    NSNotificationCenter *nc=[NSNotificationCenter defaultCenter];
    [nc addObserver:self selector:@selector(trackEvent:) name:AVPlayerItemDidPlayToEndTimeNotification object:item];
    [nc addObserver:self selector:@selector(trackEvent:) name:AVPlayerItemFailedToPlayToEndTimeNotification object:item];
    self.timer=[NSTimer scheduledTimerWithTimeInterval:.15 target:self selector:@selector(tick:) userInfo:nil repeats:YES];
}
- (void)trackEvent:(NSNotification *)event {
    [self performSelectorOnMainThread:@selector(nextTrack:) withObject:event waitUntilDone:NO];
}
- (void)nextTrack:(NSNotification *)event {
    if(event.object!=self.audio.currentItem)return;
    if([event.name isEqualToString:AVPlayerItemFailedToPlayToEndTimeNotification]){[self failTrack];return;}
    if([self expired] || !self.sessionActive)return;
    if((NSUInteger)(self.index+1)<self.queue.count)[self loadTrack:self.index+1 at:0 play:YES];
    else {[self armSleep:0];[self pause];[self loadTrack:0 at:0 play:NO];[prefs() removeObjectForKey:[self progressKey]];}
}
- (void)interruption:(NSNotification *)n {
    if([n.userInfo[AVAudioSessionInterruptionTypeKey] integerValue]==1){
        self.interrupted=self.sessionActive;
        [self pause];
    }else if(self.interrupted){
        self.interrupted=NO;
        if(([n.userInfo[AVAudioSessionInterruptionOptionKey] integerValue]&1) && (!self.deadline || self.deadline>now()))[self start];
    }
}
- (void)route:(NSNotification *)n {
    if([n.userInfo[AVAudioSessionRouteChangeReasonKey] integerValue]==2){self.interrupted=NO;[self pause];}
}
- (NSInteger)remote:(MPRemoteCommandEvent *)event {
    if(!self.audio)return 100;
    MPRemoteCommandCenter *c=[MPRemoteCommandCenter sharedCommandCenter];
    MPRemoteCommand *command=[event command];
    self.interrupted=NO;
    if(command==c.changePlaybackPositionCommand) [self seek:[(MPChangePlaybackPositionCommandEvent *)event positionTime]];
    else if(command==c.skipForwardCommand || command==c.skipBackwardCommand)
        [self seek:[self position]+(command==c.skipForwardCommand?15:-15)];
    else if(command==c.pauseCommand || (command==c.togglePlayPauseCommand && (self.audio.rate>0)))[self pause];
    else [self start];
    return self.problem?200:0;
}
- (void)controls:(BOOL)enable {
    MPRemoteCommandCenter *c=[MPRemoteCommandCenter sharedCommandCenter];
    NSArray *commands=@[c.playCommand,c.pauseCommand,c.togglePlayPauseCommand,c.changePlaybackPositionCommand,c.skipForwardCommand,c.skipBackwardCommand];
    c.skipForwardCommand.preferredIntervals=c.skipBackwardCommand.preferredIntervals=@[@(15.0)];
    for(NSUInteger j=0;j<commands.count;j++){
        MPRemoteCommand *command=commands[j];
        [command removeTarget:self];
        if(enable)[command addTarget:self action:@selector(remote:)];
    }
    NSNotificationCenter *nc=[NSNotificationCenter defaultCenter];
    [nc removeObserver:self name:AVAudioSessionInterruptionNotification object:nil];
    [nc removeObserver:self name:AVAudioSessionRouteChangeNotification object:nil];
    if(enable){
        [nc addObserver:self selector:@selector(interruption:) name:AVAudioSessionInterruptionNotification object:nil];
        [nc addObserver:self selector:@selector(route:) name:AVAudioSessionRouteChangeNotification object:nil];
    }
}
- (void)stop {
    [self pause];[self releaseTrack];[self publish];
    if(self.registered){@try{[self controls:NO];}@catch(id exception){}}
    self.registered=NO;self.interrupted=NO;self.queue=nil;[self armSleep:0];self.problem=nil;self.index=0;
}
- (void)handle:(NSString *)value root:(UIViewController *)root reply:(MediaReply)reply {
    NSDictionary *d=[NSJSONSerialization JSONObjectWithData:[value dataUsingEncoding:4] options:0 error:0];
    if(![d isKindOfClass:[NSDictionary class]] || ![d[@"op"] isKindOfClass:[NSString class]]){reply(nil,@"Bad media command");return;}
    NSString *op=d[@"op"],*key=d[@"key"];
    NSURL *url=mediaURL(key);
    if([op isEqualToString:@"journey"]){
        reply(jsonString([self takeTime:d[@"ack"]]),nil);return;
    }
    if([op isEqualToString:@"begin"]){
        if(self.output || root.presentedViewController){reply(nil,@"Another file is open.");return;}
        NSString *ext=d[@"ext"];
        if(![@[@"zip",@"epub",@"pdf",@"mp3",@"m4b",@"m4a",@"aac",@"wav"] containsObject:ext]){reply(nil,@"Unknown format");return;}
        BOOL archive=[ext isEqualToString:@"zip"];
        NSString *token=[NSUUID UUID].UUIDString;
        NSString *name=archive?@"Books-and-Paws.zip":[[token stringByAppendingString:@"."] stringByAppendingString:ext];
        NSURL *dir=archive?[NSURL fileURLWithPath:NSTemporaryDirectory() isDirectory:YES]:documents();
        self.destination=[dir URLByAppendingPathComponent:name];
        if(![[@"" dataUsingEncoding:4] writeToURL:self.destination atomically:YES]){reply(nil,@"Storage full");return;}
        self.output=[NSFileHandle fileHandleForWritingToURL:self.destination error:0];
        if(!self.output){reply(nil,@"Cannot write");return;}
        self.incoming=archive?nil:token;
        reply(jsonString(@{@"key":token}),nil);return;
    }
    if([op isEqualToString:@"chunk"]){
        NSData *part=[[NSData alloc] initWithBase64EncodedString:d[@"data"] options:0];
        if(!part.length || part.length>1048576 || ![self.output writeData:part error:0]){reply(nil,@"Write failed");return;}
        reply(@"{}",nil);return;
    }
    if([op isEqualToString:@"commit"] || [op isEqualToString:@"abort"]){
        BOOL ok=[self.output closeAndReturnError:0];self.output=nil;
        BOOL cancel=[op isEqualToString:@"abort"];
        if(!ok || cancel){
            if(self.destination)[[NSFileManager defaultManager] removeItemAtURL:self.destination error:0];
        }else if(self.incoming){
            [prefs() setObject:self.destination.lastPathComponent forKey:filePref(self.incoming)];
        }else{
            UIActivityViewController *sheet=[[UIActivityViewController alloc] initWithActivityItems:@[self.destination] applicationActivities:nil];
            [root presentViewController:sheet animated:YES completion:nil];
        }
        self.destination=nil;self.incoming=nil;
        reply(ok||cancel?@"{}":nil,ok||cancel?nil:@"Could not finish");return;
    }
    // Track positions are indexed within the playlist keyed by its first file.
    if([op isEqualToString:@"order"] && url){
        NSString *progress=[@"listen-" stringByAppendingString:key];
        if([d[@"index"] isKindOfClass:[NSNumber class]] && [d[@"time"] isKindOfClass:[NSNumber class]]){
            [prefs() setObject:@{@"index":@([d[@"index"] integerValue]), @"time":@([d[@"time"] doubleValue]),
                @"duration":@([d[@"duration"] doubleValue]), @"speed":@([d[@"speed"] doubleValue]?:1.0)} forKey:progress];
        }else [prefs() removeObjectForKey:progress];
        reply(@"{}",nil);return;
    }
    if([op isEqualToString:@"position"] && url){
        NSString *progress=[@"listen-" stringByAppendingString:key];
        NSString *page=[@"page-" stringByAppendingString:key];
        NSDictionary *state=[prefs() objectForKey:progress];
        NSNumber *savedPage=[prefs() objectForKey:page];
        reply(state?jsonString(state):(savedPage?jsonString(@{@"index":savedPage}):@"{}"),nil);return;
    }
    if([op isEqualToString:@"pick"]){
        if(root.presentedViewController || self.pickerReply){reply(nil,@"Close the other picker first.");return;}
        UIDocumentPickerViewController *picker=[[UIDocumentPickerViewController alloc] initForOpeningContentTypes:@[UTTypeData] asCopy:YES];
        picker.allowsMultipleSelection=YES;picker.delegate=self;
        self.pickerReply=reply;
        [root presentViewController:picker animated:YES completion:nil];return;
    }
    if([op isEqualToString:@"remove"]){
        if(url && [[NSFileManager defaultManager] removeItemAtURL:url error:0]){
            [prefs() removeObjectForKey:filePref(key)];
            [prefs() removeObjectForKey:[@"page-" stringByAppendingString:key]];
            [prefs() removeObjectForKey:[@"listen-" stringByAppendingString:key]];
        }
        reply(@"{}",nil);return;
    }
    if([op isEqualToString:@"bytes"]){
        NSInteger offset=[d[@"offset"] integerValue], length=[d[@"length"] integerValue];
        NSFileHandle *f=url?[NSFileHandle fileHandleForReadingFromURL:url error:0]:nil;
        if(!f || offset<0 || length<0 || length>1048576 || ![f seekToOffset:offset error:0]){reply(nil,@"Could not open this file.");return;}
        NSData *bytes=[f readDataUpToLength:length error:0];
        [f closeAndReturnError:0];
        reply(bytes?[bytes base64EncodedStringWithOptions:0]:@"",nil);return;
    }
    if([op isEqualToString:@"pdf"]){
        PDFDocument *doc=url?[[PDFDocument alloc] initWithURL:url]:nil;
        if(!doc || [doc isLocked] || !doc.pageCount || root.presentedViewController){reply(nil,@"Choose an unlocked PDF on this device.");return;}
        self.readingKey=key;
        self.pdfKey=[@"page-" stringByAppendingString:key];
        NSUInteger index=[(d[@"index"]?:[prefs() objectForKey:self.pdfKey]) integerValue];
        self.pdfReply=reply;
        self.reader=[[PageReader alloc] init];
        self.pdf=[[PDFView alloc] init];self.pdf.document=doc; self.pdf.displayMode=0; self.reader.page=self.pdf;
        self.reader.view.backgroundColor=self.pdf.backgroundColor;
        self.reader.folio=[[UILabel alloc] init];
        self.reader.folio.textAlignment=1;
        self.reader.folio.userInteractionEnabled=YES;
        for(NSUInteger j=0;j<2;j++){
            UIView *view=j?(UIView *)self.pdf:self.reader.folio;
            [self.reader.view addSubview:view];
            UITapGestureRecognizer *tap=[[UITapGestureRecognizer alloc] initWithTarget:self.reader action:@selector(toggleTools)];
            tap.cancelsTouchesInView=NO;
            [view addGestureRecognizer:tap];
        }
        for(NSUInteger direction=1;direction<=2;direction++){
            UISwipeGestureRecognizer *swipe=[[UISwipeGestureRecognizer alloc] initWithTarget:self action:@selector(turnPDF:)];
            swipe.direction=direction;
            [self.pdf addGestureRecognizer:swipe];
        }
        self.reader.navigationItem.leftBarButtonItems=@[[[UIBarButtonItem alloc] initWithTitle:@"Go to" style:0 target:self action:@selector(jumpPDF)],[[UIBarButtonItem alloc] initWithTitle:@"Notes" style:0 target:self action:@selector(pdfNotes)]];
        self.reader.navigationItem.rightBarButtonItem=[[UIBarButtonItem alloc] initWithTitle:@"Done" style:0 target:self action:@selector(finishPDF)];
        PageNavigation *nav=[[PageNavigation alloc] initWithRootViewController:self.reader];
        nav.navigationBarHidden=YES;
        nav.modalPresentationStyle=0;
        [root presentViewController:nav animated:YES completion:^{
            self.lastRead=self.lastTouch=now();
            self.pageTimer=[NSTimer scheduledTimerWithTimeInterval:5 target:self selector:@selector(samplePage:) userInfo:nil repeats:YES];
            self.pdf.autoScales=YES;
            [self.pdf goToPage:[doc pageAtIndex:index<doc.pageCount?index:0]];
            [[NSNotificationCenter defaultCenter] addObserver:self selector:@selector(pageChanged:) name:PDFViewPageChangedNotification object:self.pdf];
            [self pageChanged:nil];
#if defined(BP_AUDIO_TEST) && TARGET_OS_SIMULATOR
            if ([[NSProcessInfo processInfo].environment[@"BP_AUDIO_TEST"] isEqualToString:@"pdf"]) {
                BOOL initial=nav.navigationBarHidden && [self.reader.folio.text isEqualToString:@"2"] && self.pdf.bounds.size.height>0;
                [self.reader toggleTools];
                BOOL shown=!nav.navigationBarHidden;
                [self.reader toggleTools];
                NSString *result=initial && shown && nav.navigationBarHidden?@"passed full screen PDF, page 2, reveal and hide":@"failed PDF controls";
                [result writeToURL:[documents() URLByAppendingPathComponent:@"pdf-log.txt"] atomically:YES encoding:4 error:0];
            }
#endif
        }];
        return;
    }
    @try {
    if([op isEqualToString:@"load"]){
        NSArray *keys=d[@"keys"];
        if(![keys isKindOfClass:[NSArray class]] || !keys.count || ![d[@"title"] isKindOfClass:[NSString class]]){reply(nil,@"No tracks");return;}
        for(NSUInteger j=0;j<keys.count;j++)if(![keys[j] isKindOfClass:[NSString class]]){reply(nil,@"Invalid track");return;}
        if(!self.audio || ![self.queue isEqual:keys]){
            [self stop];self.queue=keys;self.title=d[@"title"];
            NSDictionary *saved=[prefs() objectForKey:[self progressKey]]?:d[@"saved"];
            self.speed=[saved[@"speed"] doubleValue]?:1.0;
            NSInteger i=[saved[@"index"] integerValue];
            [self loadTrack:i>=0 && (NSUInteger)i<keys.count?i:0 at:[saved[@"time"] doubleValue] play:NO];
        }
    }else if([op isEqualToString:@"stop"])[self stop];
    else if([op isEqualToString:@"play"])[self start];
    else if([op isEqualToString:@"pause"])[self pause];
    else if([op isEqualToString:@"seek"])[self seek:[d[@"n"] doubleValue]];
    else if([op isEqualToString:@"track"])[self loadTrack:[d[@"n"] integerValue] at:[d[@"position"] doubleValue] play:(self.audio.rate>0)];
    else if([op isEqualToString:@"sleep"])[self armSleep:[d[@"n"] doubleValue]];
    else if([op isEqualToString:@"speed"]){
        [self sampleAudio];self.speed=[d[@"n"] doubleValue];if(self.audio.rate>0)self.audio.rate=(float)self.speed;[self checkpoint];[self publish];
    }
    } @catch(id exception){[self failTrack];}
    [self expired];
    reply(jsonString(@{@"time":@([self position]),@"duration":@(self.length),
        @"index":@(self.index),@"playing":@((BOOL)(self.audio.rate>0)),@"speed":@(self.speed),@"deadline":@(self.deadline),@"error":self.problem?:@""}),nil);
}
@end

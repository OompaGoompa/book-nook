// Included by BookNook.m. All commands and AVAudioPlayer delegates run on the main thread.
#if __has_include(<UIKit/UIKit.h>)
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
@interface NookMedia : NSObject <UIDocumentPickerDelegate,AVAudioPlayerDelegate>
@property(nonatomic,copy) MediaReply pickerReply;
@property(nonatomic,strong) AVAudioPlayer *audio;
@property(nonatomic,strong) NSArray *queue;
@property(nonatomic,copy) NSString *title, *problem;
@property(nonatomic) NSInteger index;
@property(nonatomic) double speed, deadline;
@property(nonatomic,strong) NSTimer *timer;
@property(nonatomic,strong) PDFView *pdf;
@property(nonatomic,strong) UIViewController *reader;
@property(nonatomic,copy) NSString *pdfKey;
@end
@implementation NookMedia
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
    NSUInteger page=[self.pdf.document indexForPage:self.pdf.currentPage];
    if(page>=self.pdf.document.pageCount)return;
    [prefs() setObject:@(page) forKey:self.pdfKey];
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
- (void)finishPDF {
    [self pageChanged:nil];
    [[NSNotificationCenter defaultCenter] removeObserver:self name:PDFViewPageChangedNotification object:self.pdf];
    [self.reader dismissViewControllerAnimated:YES completion:nil];
    self.pdf=nil; self.reader=nil; self.pdfKey=nil;
}
- (void)publish {
    AVAudioPlayer *p=self.audio;
    [MPNowPlayingInfoCenter defaultCenter].nowPlayingInfo=p?@{
        MPMediaItemPropertyTitle:self.title?:@"Books & Paws",
        MPMediaItemPropertyPlaybackDuration:@(p.duration),
        MPNowPlayingInfoPropertyElapsedPlaybackTime:@(p.currentTime),
        MPNowPlayingInfoPropertyPlaybackRate:@(p.playing?self.speed:0.0)
    }:nil;
}
- (NSString *)progressKey {
    return [@"listen-" stringByAppendingString:self.queue[0]];
}
- (void)checkpoint {
    if(self.audio && self.queue.count)
        [prefs() setObject:@{@"index":@(self.index),@"time":@(self.audio.currentTime),@"speed":@(self.speed)} forKey:[self progressKey]];
}
- (void)tick:(NSTimer *)timer {
    if(self.deadline>0 && self.deadline<=now()){self.deadline=0;[self pause];}
    else [self checkpoint];
}
- (void)pause {
    [self.audio pause]; [self checkpoint]; [self publish];
    [self.timer invalidate]; self.timer=nil;
    [[AVAudioSession sharedInstance] setActive:NO withOptions:1 error:0];
}
- (void)start {
    AVAudioSession *session=[AVAudioSession sharedInstance];
    if(!self.audio || ![session setCategory:AVAudioSessionCategoryPlayback error:0] ||
       ![session setActive:YES error:0] || ![self.audio play]){
        self.problem=@"Could not play this file. Check its format and audio output.";
        [self pause];return;
    }
    self.problem=nil;
    if(!self.timer)self.timer=[NSTimer scheduledTimerWithTimeInterval:2 target:self selector:@selector(tick:) userInfo:nil repeats:YES];
    [self publish];
}
- (void)seek:(double)t {
    self.audio.currentTime=t<0?0:t>self.audio.duration?self.audio.duration:t;
    [self checkpoint];[self publish];
}
- (void)loadTrack:(NSInteger)i at:(double)t play:(BOOL)play {
    if(i<0 || (NSUInteger)i>=self.queue.count)return;
    NSURL *url=mediaURL(self.queue[i]);
    AVAudioPlayer *p=url?[[AVAudioPlayer alloc] initWithContentsOfURL:url error:0]:nil;
    if(!p || p.duration<=0){
        self.problem=@"Audio unavailable. Reattach an unprotected MP3, M4B, M4A, AAC or WAV file.";
        [self pause];return;
    }
    [self.audio pause];self.audio.delegate=nil;self.audio=p;self.index=i;self.problem=nil;
    p.delegate=self; p.enableRate=YES; p.rate=(float)self.speed;
    [self seek:t];
    if(play)[self start];else [self pause];
}
- (void)audioPlayerDidFinishPlaying:(AVAudioPlayer *)player successfully:(BOOL)ok {
    if(player!=self.audio)return;
    if(!ok){self.problem=@"Could not finish this track.";[self pause];return;}
    if((NSUInteger)(self.index+1)<self.queue.count)[self loadTrack:self.index+1 at:0 play:YES];
    else [self loadTrack:0 at:0 play:NO];
}
- (void)audioPlayerDecodeErrorDidOccur:(AVAudioPlayer *)player error:(NSError *)error {
    if(player==self.audio){self.problem=@"This audio could not be decoded.";[self pause];}
}
- (void)interruption:(NSNotification *)n {
    if([n.userInfo[AVAudioSessionInterruptionTypeKey] integerValue]==1)[self pause];
}
- (void)route:(NSNotification *)n {
    if([n.userInfo[AVAudioSessionRouteChangeReasonKey] integerValue]==2)[self pause];
}
- (NSInteger)remote:(MPRemoteCommandEvent *)event {
    if(!self.audio)return 100;
    MPRemoteCommandCenter *c=[MPRemoteCommandCenter sharedCommandCenter];
    MPRemoteCommand *command=[event command];
    if(command==c.skipForwardCommand || command==c.skipBackwardCommand)
        [self seek:self.audio.currentTime+(command==c.skipForwardCommand?15:-15)];
    else if(command==c.pauseCommand || (command==c.togglePlayPauseCommand && self.audio.playing))[self pause];
    else [self start];
    return self.problem?200:0;
}
- (void)controls:(BOOL)enable {
    MPRemoteCommandCenter *c=[MPRemoteCommandCenter sharedCommandCenter];
    NSArray *commands=@[c.playCommand,c.pauseCommand,c.togglePlayPauseCommand,c.skipForwardCommand,c.skipBackwardCommand];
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
    if(self.audio){[self pause];self.audio.delegate=nil;self.audio=nil;[self publish];}
    if(self.queue)[self controls:NO];
    self.queue=nil;self.deadline=0;self.problem=nil;
}
- (void)handle:(NSString *)value root:(UIViewController *)root reply:(MediaReply)reply {
    NSDictionary *d=[NSJSONSerialization JSONObjectWithData:[value dataUsingEncoding:4] options:0 error:0];
    if(![d isKindOfClass:[NSDictionary class]] || ![d[@"op"] isKindOfClass:[NSString class]]){reply(nil,@"Bad media command");return;}
    NSString *op=d[@"op"],*key=d[@"key"];
    NSURL *url=mediaURL(key);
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
        self.pdfKey=[@"page-" stringByAppendingString:key];
        NSUInteger index=[[prefs() objectForKey:self.pdfKey] integerValue];
        self.reader=[[UIViewController alloc] init];
        self.pdf=[[PDFView alloc] init];self.pdf.document=doc; self.pdf.displayMode=0; self.reader.view=self.pdf;
        for(NSUInteger direction=1;direction<=2;direction++){
            UISwipeGestureRecognizer *swipe=[[UISwipeGestureRecognizer alloc] initWithTarget:self action:@selector(turnPDF:)];
            swipe.direction=direction;
            [self.pdf addGestureRecognizer:swipe];
        }
        self.reader.navigationItem.leftBarButtonItem=[[UIBarButtonItem alloc] initWithTitle:@"Go to" style:0 target:self action:@selector(jumpPDF)];
        self.reader.navigationItem.rightBarButtonItem=[[UIBarButtonItem alloc] initWithTitle:@"Done" style:0 target:self action:@selector(finishPDF)];
        UINavigationController *nav=[[UINavigationController alloc] initWithRootViewController:self.reader];
        nav.modalPresentationStyle=0;
        [root presentViewController:nav animated:YES completion:^{
            self.pdf.autoScales=YES;
            [self.pdf goToPage:[doc pageAtIndex:index<doc.pageCount?index:0]];
            [[NSNotificationCenter defaultCenter] addObserver:self selector:@selector(pageChanged:) name:PDFViewPageChangedNotification object:self.pdf];
            [self pageChanged:nil];
        }];
        reply(@"{}",nil);return;
    }
    if([op isEqualToString:@"load"]){
        NSArray *keys=d[@"keys"];
        if(![keys isKindOfClass:[NSArray class]] || !keys.count || ![d[@"title"] isKindOfClass:[NSString class]]){reply(nil,@"No tracks");return;}
        if(![self.queue isEqual:keys]){
            [self stop];self.queue=keys;self.title=d[@"title"];[self controls:YES];
            NSDictionary *saved=[prefs() objectForKey:[self progressKey]];
            self.speed=[saved[@"speed"] doubleValue]?:1.0;
            NSInteger i=[saved[@"index"] integerValue];
            [self loadTrack:i>=0 && (NSUInteger)i<keys.count?i:0 at:[saved[@"time"] doubleValue] play:NO];
        }
    }else if([op isEqualToString:@"stop"])[self stop];
    else if([op isEqualToString:@"play"])[self start];
    else if([op isEqualToString:@"pause"])[self pause];
    else if([op isEqualToString:@"seek"])[self seek:[d[@"n"] doubleValue]];
    else if([op isEqualToString:@"track"])[self loadTrack:[d[@"n"] integerValue] at:0 play:self.audio.playing];
    else if([op isEqualToString:@"sleep"])self.deadline=[d[@"n"] doubleValue];
    else if([op isEqualToString:@"speed"]){
        self.speed=[d[@"n"] doubleValue];self.audio.rate=(float)self.speed;[self checkpoint];[self publish];
    }
    reply(jsonString(@{@"time":@(self.audio.currentTime),@"duration":@(self.audio.duration),
        @"index":@(self.index),@"playing":@(self.audio.playing),@"speed":@(self.speed),@"deadline":@(self.deadline),@"error":self.problem?:@""}),nil);
}
@end

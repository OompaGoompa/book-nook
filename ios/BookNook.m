#if __has_include(<UIKit/UIKit.h>)
#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>
#else
#import "PublicAPI.h"
#endif
#import "Media.h"

// Keep the web view edge-to-edge. The room and full-screen reader can hide system controls.
@interface LibraryController : UIViewController
@property(nonatomic) BOOL immersive;
@property(nonatomic) UIStatusBarStyle barStyle;
@end
@implementation LibraryController
- (BOOL)prefersStatusBarHidden { return self.immersive; }
- (BOOL)prefersHomeIndicatorAutoHidden { return self.immersive; }
- (UIStatusBarStyle)preferredStatusBarStyle { return self.barStyle; }
@end

@interface NookApp : UIResponder <UIApplicationDelegate>
@end
@implementation NookApp
@end

@interface NookScene : UIResponder <UIWindowSceneDelegate, WKUIDelegate, WKNavigationDelegate, WKScriptMessageHandlerWithReply>
@property(nonatomic,strong) UIWindow *window;
@property(nonatomic,strong) NSURL *home;
@property(nonatomic,strong) WKWebView *web;
@property(nonatomic,strong) UILabel *status;
@property(nonatomic) NSInteger restarts;
@property(nonatomic,strong) NookMedia *media;
@end

@implementation NookScene
- (void)scene:(UIScene *)scene willConnectToSession:(UISceneSession *)session
        options:(UISceneConnectionOptions *)options {
    UIWindow *window = [[UIWindow alloc] initWithWindowScene:(UIWindowScene *)scene];
    self.window = window;
    LibraryController *root = [[LibraryController alloc] init];
    window.rootViewController = root;
    root.view.backgroundColor = [UIColor colorWithRed:1 green:0.988 blue:0.961 alpha:1];
    self.status = [[UILabel alloc] init];
    self.status.frame = root.view.bounds;
    self.status.autoresizingMask = 18;
    self.status.textAlignment = 1;
    self.status.numberOfLines = 0;
    self.status.text = @"Books & Paws\nOpening your library…";
    [root.view addSubview:self.status];
    [window makeKeyAndVisible];
    [self performSelector:@selector(startLibrary) withObject:nil afterDelay:0.1];
}
- (void)startLibrary {
    UIView *container = self.window.rootViewController.view;
    if (!container || self.web) return;
    WKWebViewConfiguration *config = [[WKWebViewConfiguration alloc] init];
    [config.userContentController addScriptMessageHandlerWithReply:self
        contentWorld:[WKContentWorld pageWorld] name:@"bookNook"];
    WKWebView *web = [[WKWebView alloc] initWithFrame:container.bounds configuration:config];
    self.web = web;
    web.autoresizingMask = 18;
    web.UIDelegate = self;
    web.navigationDelegate = self;
    web.scrollView.contentInsetAdjustmentBehavior = 2;
    web.scrollView.bounces = NO;
    web.opaque = NO;
    web.backgroundColor = [UIColor colorWithRed:1 green:0.988 blue:0.961 alpha:1];
    [container addSubview:web];
    NSURL *files = [[[NSBundle mainBundle] resourceURL] URLByAppendingPathComponent:@"Library" isDirectory:YES];
    self.home = [files URLByAppendingPathComponent:@"index.html"];
    [web loadFileURL:self.home allowingReadAccessToURL:files];
}

- (void)webView:(WKWebView *)web decidePolicyForNavigationAction:(WKNavigationAction *)action
        decisionHandler:(void (^)(WKNavigationActionPolicy))reply {
    NSURL *url = action.request.URL;
    reply(url.isFileURL && [url.path isEqualToString:self.home.path] ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}
- (void)showError:(NSString *)message {
    self.status.text = message;
    [self.web removeFromSuperview];
}
- (void)webView:(WKWebView *)web didFailProvisionalNavigation:(WKNavigation *)nav withError:(NSError *)error {
    [self showError:@"Books & Paws · BN2-A\nCould not open the bundled library."];
}
- (void)webView:(WKWebView *)web didFailNavigation:(WKNavigation *)nav withError:(NSError *)error {
    [self showError:@"Books & Paws · BN2-B\nLibrary loading was interrupted."];
}
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)web {
    self.restarts += 1;
    if (self.restarts == 1) [web reload];
    else [self showError:@"Books & Paws · BN2-C\nThe library process stopped twice."];
}

// WebKit forwards JavaScript confirmation dialogs to the host.
- (void)webView:(WKWebView *)web runJavaScriptConfirmPanelWithMessage:(NSString *)message
        initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(BOOL))done {
    UIViewController *root = self.window.rootViewController;
    if (root.presentedViewController) { done(NO); return; }
    UIAlertController *dialog = [UIAlertController alertControllerWithTitle:@"Books & Paws" message:message preferredStyle:1];
    [dialog addAction:[UIAlertAction actionWithTitle:@"Cancel" style:1 handler:^(UIAlertAction *a) {done(NO);}]];
    [dialog addAction:[UIAlertAction actionWithTitle:@"Continue" style:0 handler:^(UIAlertAction *a) {done(YES);}]];
    [root presentViewController:dialog animated:YES completion:nil];
}
- (void)webView:(WKWebView *)web runJavaScriptAlertPanelWithMessage:(NSString *)message
        initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(void))done {
    UIViewController *root = self.window.rootViewController;
    if (root.presentedViewController) { done(); return; }
    UIAlertController *dialog = [UIAlertController alertControllerWithTitle:@"Books & Paws" message:message preferredStyle:1];
    [dialog addAction:[UIAlertAction actionWithTitle:@"OK" style:0 handler:^(UIAlertAction *a) {done();}]];
    [root presentViewController:dialog animated:YES completion:nil];
}

- (void)userContentController:(WKUserContentController *)controller
        didReceiveScriptMessage:(WKScriptMessage *)message
        replyHandler:(void (^)(id, NSString *))reply {
    if (!message.frameInfo.isMainFrame || ![message.body isKindOfClass:[NSDictionary class]]) {
        reply(nil, @"Unexpected request"); return;
    }
    NSString *command = [message.body objectForKey:@"command"];
    NSString *value = [message.body objectForKey:@"value"];
    if (![command isKindOfClass:[NSString class]] || ![value isKindOfClass:[NSString class]]) {
        reply(nil, @"Invalid request"); return;
    }
#if defined(BP_AUDIO_TEST) && TARGET_OS_SIMULATOR
    NSString *test=[NSProcessInfo processInfo].environment[@"BP_AUDIO_TEST"];
    if ([command isEqualToString:@"audioCheck"] && [test isEqualToString:@"pdf"]) {
        reply(@"",nil);
        NSURL *file=[documents() URLByAppendingPathComponent:@"Preview.pdf"];
        UIGraphicsPDFRenderer *renderer=[[UIGraphicsPDFRenderer alloc] initWithBounds:CGRectMake(0,0,336,674) format:[[UIGraphicsPDFRendererFormat alloc] init]];
        [renderer writePDFToURL:file withActions:^(UIGraphicsPDFRendererContext *context) {
            for (NSString *text in @[@"Chapter one", @"The night garden"]) {
                [context beginPage];
                [text drawAtPoint:CGPointMake(20,30) withAttributes:@{NSFontAttributeName:[UIFont boldSystemFontOfSize:22]}];
                [@"At dusk, a fox wandered through the garden. The shadows of tall trees stretched across the path." drawInRect:CGRectMake(20,76,296,500) withAttributes:@{NSFontAttributeName:[UIFont systemFontOfSize:17]}];
            }
        } error:nil];
        [prefs() setObject:@"Preview.pdf" forKey:filePref(@"test-pdf")];
        if(!self.media)self.media=[[NookMedia alloc] init];
        [self.media handle:jsonString(@{@"op":@"pdf",@"key":@"test-pdf",@"index":@1}) root:self.window.rootViewController reply:^(id result, NSString *problem){}];
        return;
    }
    if ([command isEqualToString:@"audioCheck"]) {
        if(test && value.length)[value writeToURL:[documents() URLByAppendingPathComponent:@"test-log.txt"] atomically:YES encoding:4 error:0];
        reply(test?:@"",nil);return;
    }
    // Substitute only the picker. Use the installed app's actual controls, bridge and playback.
    if(test && [command isEqualToString:@"media"]){
        NSDictionary *params=[NSJSONSerialization JSONObjectWithData:[value dataUsingEncoding:4] options:0 error:0];
        if([params[@"op"] isEqualToString:@"pick"]){
            NSMutableArray *files=[NSMutableArray array];
            for(NSString *name in @[@"Part 2.mp3",@"Part 1.mp3"]){
                NSURL *url=[documents() URLByAppendingPathComponent:name];
                NSString *key=[NSUUID UUID].UUIDString;
                [prefs() setObject:name forKey:filePref(key)];
                NSNumber *size=[[NSFileManager defaultManager] attributesOfItemAtPath:url.path error:0][NSFileSize];
                [files addObject:@{@"key":key,@"name":name,@"size":size?:@0}];
            }
            reply(jsonString(files),nil);return;
        }
    }
#endif
    if ([command isEqualToString:@"display"]) {
        LibraryController *root=(LibraryController *)self.window.rootViewController;
        root.immersive=[value isEqualToString:@"immersive"];
        root.barStyle=[value isEqualToString:@"night"]?UIStatusBarStyleLightContent:
            [value isEqualToString:@"day"]?UIStatusBarStyleDarkContent:UIStatusBarStyleDefault;
        [root setNeedsStatusBarAppearanceUpdate];
        [root setNeedsUpdateOfHomeIndicatorAutoHidden];
        reply([NSNull null],nil);return;
    }
    if ([command isEqualToString:@"appearance"]) {
        self.window.overrideUserInterfaceStyle=[value isEqualToString:@"Dark"]?2:[value isEqualToString:@"Light"]?1:0;
        reply([NSNull null],nil);return;
    }
    if ([command isEqualToString:@"media"]) {
        if(!self.media) self.media=[[NookMedia alloc] init];
        [self.media handle:value root:self.window.rootViewController reply:reply];return;
    }
    if ([command isEqualToString:@"startup"]) {
        reply(self.restarts ? @"books" : @"room", nil); return;
    }
    NSURL *folder = [NSURL fileURLWithPath:NSHomeDirectory() isDirectory:YES];
    NSURL *library = [[folder URLByAppendingPathComponent:@"Documents" isDirectory:YES] URLByAppendingPathComponent:@"library.json"];
    if ([command isEqualToString:@"read"]) {
        if (![[NSFileManager defaultManager] fileExistsAtPath:library.path]) {
            reply([NSNull null], nil); return;
        }
        NSString *text = [NSString stringWithContentsOfURL:library encoding:4 error:0];
        reply(text, text ? nil : @"Could not read the library"); return;
    }
    if ([command isEqualToString:@"write"]) {
        BOOL ok = [value writeToURL:library atomically:YES encoding:4 error:0];
        reply([NSNull null], ok ? nil : @"Could not save the library"); return;
    }
    BOOL photo = [command isEqualToString:@"photo"];
    if (!photo && ![command isEqualToString:@"export"]) {
        reply(nil, @"Unknown action"); return;
    }
    NSURL *dir = [NSURL fileURLWithPath:NSTemporaryDirectory() isDirectory:YES];
    NSURL *output = [dir URLByAppendingPathComponent:photo ? @"Books-and-Paws.png" : @"Books-and-Paws.json"];
    NSData *data = photo ? [[NSData alloc] initWithBase64EncodedString:value options:0] : [value dataUsingEncoding:4];
    UIViewController *root = self.window.rootViewController;
    if (root.presentedViewController || ![data writeToURL:output atomically:YES]) {
        reply(nil, @"Could not export"); return;
    }
    UIActivityViewController *sheet = [[UIActivityViewController alloc] initWithActivityItems:@[output] applicationActivities:nil];
    [root presentViewController:sheet animated:YES completion:nil];
    reply([NSNull null],nil);
}

- (void)sceneWillResignActive:(UIScene *)scene { [self.media samplePage:nil];self.media.inactive=YES;self.media.readWarmup=0; }
- (void)sceneDidBecomeActive:(UIScene *)scene { [self.media expired];self.media.inactive=NO;self.media.lastRead=self.media.lastTouch=now(); }
- (void)sceneDidEnterBackground:(UIScene *)scene { [self.media checkpoint]; }
- (void)sceneDidDisconnect:(UIScene *)scene {
    [self.media.pageTimer invalidate];
    [self.media stop];
    WKWebView *web = self.web;
    [web.configuration.userContentController removeScriptMessageHandlerForName:@"bookNook" contentWorld:[WKContentWorld pageWorld]];
    self.web = nil;
    self.window = nil;
}
@end

int main(int argc, char **argv) {
    @autoreleasepool { return UIApplicationMain(argc, argv, nil, @"NookApp"); }
}

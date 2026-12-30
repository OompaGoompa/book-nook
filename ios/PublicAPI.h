// Minimal declarations of public arm64 iOS APIs for a cross-build without SDK headers.
// Builds with Apple's SDK use UIKit and WebKit directly.
typedef _Bool BOOL;
typedef long NSInteger;
typedef unsigned long NSUInteger;
typedef struct { struct { double x,y; } origin; struct { double width,height; } size; } CGRect;
#define YES ((BOOL)1)
#define NO ((BOOL)0)
#define nil ((id)0)
@class NSString, NSData, UIScene, UIWindowScene, UISceneConnectionOptions, UISceneSession, UIAlertAction, NSURL;
@protocol UIApplicationDelegate @end
@protocol UIWindowSceneDelegate @end
@protocol WKUIDelegate @end
@protocol WKNavigationDelegate @end
@protocol WKScriptMessageHandlerWithReply @end
__attribute__((objc_root_class)) @interface NSObject
+ (Class)class;
+ (instancetype)alloc;
- (instancetype)init;
- (void)performSelector:(SEL)selector withObject:(id)object afterDelay:(double)delay;
- (BOOL)isEqual:(id)other;
- (BOOL)isKindOfClass:(Class)c;
@end
@interface NSString : NSObject
- (BOOL)isEqualToString:(NSString *)s;
+ (instancetype)stringWithContentsOfURL:(NSURL *)url encoding:(NSUInteger)encoding error:(id *)error;
- (BOOL)writeToURL:(NSURL *)url atomically:(BOOL)flag encoding:(NSUInteger)encoding error:(id *)error;
- (NSData *)dataUsingEncoding:(NSUInteger)encoding;
@end
@interface NSNull : NSObject
+ (instancetype)null;
@end
@interface NSData : NSObject
- (instancetype)initWithBase64EncodedString:(NSString *)text options:(NSUInteger)opt;
- (BOOL)writeToURL:(NSURL *)url atomically:(BOOL)flag;
@end
@interface NSArray : NSObject
+ (instancetype)arrayWithObjects:(const id [])values count:(NSUInteger)n;
@end
@interface NSDictionary : NSObject
- (id)objectForKey:(id)key;
@end
@interface NSURL : NSObject
@property(readonly) NSString *path;
@property(readonly) BOOL isFileURL;
+ (instancetype)fileURLWithPath:(NSString *)path isDirectory:(BOOL)dir;
- (NSURL *)URLByAppendingPathComponent:(NSString *)part;
- (NSURL *)URLByAppendingPathComponent:(NSString *)part isDirectory:(BOOL)dir;
@end
@interface NSURLRequest : NSObject
@property(readonly) NSURL *URL;
@end
@interface NSBundle : NSObject
+ (NSBundle *)mainBundle;
@property(readonly) NSURL *resourceURL;
@end
@interface NSFileManager : NSObject
+ (instancetype)defaultManager;
- (BOOL)fileExistsAtPath:(NSString *)path;
@end
extern NSString *NSHomeDirectory(void);
extern NSString *NSTemporaryDirectory(void);
@interface UIResponder : NSObject @end
@interface UIColor : NSObject
+ (instancetype)colorWithRed:(double)r green:(double)g blue:(double)b alpha:(double)a;
@end
@interface UIView : UIResponder
@property(nonatomic) CGRect frame;
@property(readonly) CGRect bounds;
@property(nonatomic) NSUInteger autoresizingMask;
- (void)addSubview:(UIView *)view;
- (void)removeFromSuperview;
@property(nonatomic) BOOL opaque;
@property(nonatomic,strong) UIColor *backgroundColor;
@end
@interface UILabel : UIView
@property(nonatomic,copy) NSString *text;
@property(nonatomic) NSInteger textAlignment;
@property(nonatomic) NSInteger numberOfLines;
@end
@class WKNavigation, NSError;
@interface UIScrollView : UIView
@property(nonatomic) BOOL bounces;
@property(nonatomic) NSInteger contentInsetAdjustmentBehavior;
@end
typedef NSInteger UIStatusBarStyle;
#define UIStatusBarStyleDefault 0
#define UIStatusBarStyleLightContent 1
#define UIStatusBarStyleDarkContent 3
@interface UIViewController : UIResponder
- (void)setNeedsStatusBarAppearanceUpdate;
- (void)setNeedsUpdateOfHomeIndicatorAutoHidden;
@property(nonatomic,strong) UIView *view;
@property(readonly) UIViewController *presentedViewController;
- (void)presentViewController:(UIViewController *)controller animated:(BOOL)flag completion:(void (^)(void))completion;
@end
@interface UIAlertAction : NSObject
+ (instancetype)actionWithTitle:(NSString *)title style:(NSInteger)style handler:(void (^)(UIAlertAction *))handler;
@end
@interface UIAlertController : UIViewController
+ (instancetype)alertControllerWithTitle:(NSString *)title message:(NSString *)message preferredStyle:(NSInteger)style;
- (void)addAction:(UIAlertAction *)action;
@end
@interface UIActivityViewController : UIViewController
- (instancetype)initWithActivityItems:(NSArray *)items applicationActivities:(NSArray *)activities;
@end
@interface UIWindow : UIView
@property(nonatomic) NSInteger overrideUserInterfaceStyle;
- (instancetype)initWithWindowScene:(UIWindowScene *)scene;
@property(nonatomic,strong) UIViewController *rootViewController;
- (void)makeKeyAndVisible;
@end
extern int UIApplicationMain(int,char **,NSString *,NSString *);
@interface WKFrameInfo : NSObject
@property(readonly) BOOL isMainFrame;
@end
@interface WKScriptMessage : NSObject
@property(readonly) id body;
@property(readonly) WKFrameInfo *frameInfo;
@end
@interface WKContentWorld : NSObject
+ (instancetype)pageWorld;
@end
@interface WKUserContentController : NSObject
- (void)addScriptMessageHandlerWithReply:(id)handler contentWorld:(WKContentWorld *)world name:(NSString *)name;
- (void)removeScriptMessageHandlerForName:(NSString *)name contentWorld:(WKContentWorld *)world;
@end
@interface WKWebViewConfiguration : NSObject
@property(readonly) WKUserContentController *userContentController;
@end
@interface WKWebView : UIView
- (instancetype)initWithFrame:(CGRect)rect configuration:(WKWebViewConfiguration *)config;
- (id)loadFileURL:(NSURL *)url allowingReadAccessToURL:(NSURL *)dir;
- (id)reload;
@property(readonly) WKWebViewConfiguration *configuration;
@property(readonly) UIScrollView *scrollView;
@property(nonatomic,weak) id UIDelegate;
@property(nonatomic,weak) id navigationDelegate;
@end
@interface WKNavigationAction : NSObject
@property(readonly) NSURLRequest *request;
@end
typedef NSInteger WKNavigationActionPolicy;
enum { WKNavigationActionPolicyCancel=0, WKNavigationActionPolicyAllow=1 };

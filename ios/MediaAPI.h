// Public SDK declarations for the Windows arm64 build. Apple builds import framework headers.
@class NSNumber, NSNotification, NSFileHandle, PDFPage, MPRemoteCommand;
@interface NSString (LocalFiles)
@property(readonly) NSString *lowercaseString;
@property(readonly) NSUInteger length;
- (instancetype)initWithData:(NSData *)data encoding:(NSUInteger)encoding;
- (NSString *)stringByAppendingString:(NSString *)other;
- (double)doubleValue;
- (NSInteger)integerValue;
@end
@interface NSData (LocalFiles)
@property(readonly) NSUInteger length;
- (NSString *)base64EncodedStringWithOptions:(NSUInteger)options;
@end
@interface NSDictionary (LocalFiles)
+ (instancetype)dictionary;
+ (instancetype)dictionaryWithObjects:(const id[])objects forKeys:(const id[])keys count:(NSUInteger)count;
- (id)objectForKeyedSubscript:(id)key;
@end
@interface NSNumber : NSObject
+ (instancetype)numberWithDouble:(double)n;
+ (instancetype)numberWithBool:(BOOL)n;
+ (instancetype)numberWithInteger:(NSInteger)n;
+ (instancetype)numberWithUnsignedInteger:(NSUInteger)n;
- (double)doubleValue;
- (NSInteger)integerValue;
@end
@interface NSArray (LocalFiles)
@property(readonly) NSUInteger count;
- (id)objectAtIndexedSubscript:(NSUInteger)index;
- (BOOL)containsObject:(id)object;
@end
@interface NSMutableArray : NSArray
+ (instancetype)array;
+ (instancetype)arrayWithArray:(NSArray *)array;
- (void)removeLastObject;
- (void)addObject:(id)object;
@end
@interface NSUUID : NSObject
+ (instancetype)UUID;
@property(readonly) NSString *UUIDString;
@end
@interface NSJSONSerialization : NSObject
+ (id)JSONObjectWithData:(NSData *)data options:(NSUInteger)opt error:(NSError **)error;
+ (NSData *)dataWithJSONObject:(id)object options:(NSUInteger)opt error:(NSError **)error;
@end
@interface NSUserDefaults : NSObject
+ (instancetype)standardUserDefaults;
- (id)objectForKey:(NSString *)key;
- (void)setObject:(id)obj forKey:(NSString *)key;
- (void)removeObjectForKey:(NSString *)key;
@end
@interface NSNotificationCenter : NSObject
+ (instancetype)defaultCenter;
- (void)addObserver:(id)observer selector:(SEL)sel name:(NSString *)name object:(id)obj;
- (void)removeObserver:(id)observer;
@end
@interface NSNotification : NSObject
@property(readonly) NSDictionary *userInfo;
@end
@interface NSTimer : NSObject
+ (instancetype)scheduledTimerWithTimeInterval:(double)interval target:(id)target selector:(SEL)selector userInfo:(id)info repeats:(BOOL)repeats;
- (void)invalidate;
@end
@interface NSDate : NSObject
+ (instancetype)date;
@property(readonly) double timeIntervalSince1970;
@end
@interface NSURL (MediaFiles)
@property(readonly) NSString *lastPathComponent;
@property(readonly) NSString *pathExtension;
@end
@interface NSFileManager (MediaFiles)
- (BOOL)moveItemAtURL:(NSURL *)src toURL:(NSURL *)dest error:(NSError **)err;
- (BOOL)removeItemAtURL:(NSURL *)url error:(NSError **)err;
- (NSDictionary *)attributesOfItemAtPath:(NSString *)path error:(NSError **)err;
@end
extern NSString * const NSFileSize;
@interface NSFileHandle : NSObject
+ (instancetype)fileHandleForWritingToURL:(NSURL *)url error:(NSError **)err;
- (BOOL)writeData:(NSData *)data error:(NSError **)err;
+ (instancetype)fileHandleForReadingFromURL:(NSURL *)url error:(NSError **)err;
- (BOOL)seekToOffset:(unsigned long long)offset error:(NSError **)err;
- (NSData *)readDataUpToLength:(NSUInteger)n error:(NSError **)err;
- (BOOL)closeAndReturnError:(NSError **)err;
@end
@class UTType;
extern UTType * const UTTypeData;
@protocol UIDocumentPickerDelegate @end
@interface UIDocumentPickerViewController : UIViewController
- (instancetype)initForOpeningContentTypes:(NSArray *)types asCopy:(BOOL)copy;
@property(nonatomic,weak) id delegate;
@property(nonatomic) BOOL allowsMultipleSelection;
@end
typedef struct { long long value; int timescale; unsigned int flags; long long epoch; } CMTime;
extern double CMTimeGetSeconds(CMTime);
extern CMTime CMTimeMakeWithSeconds(double,int);
@interface AVPlayerItem : NSObject
@property(readonly) NSInteger status;
@property(readonly) CMTime duration;
@end
@interface AVPlayer : NSObject
+ (instancetype)playerWithURL:(NSURL *)url;
@property(readonly) AVPlayerItem *currentItem;
@property(nonatomic) float rate;
- (void)pause;
- (CMTime)currentTime;
- (void)seekToTime:(CMTime)t toleranceBefore:(CMTime)a toleranceAfter:(CMTime)b;
@end
extern NSString * const AVPlayerItemDidPlayToEndTimeNotification;
extern NSString * const AVPlayerItemFailedToPlayToEndTimeNotification;
@interface NSObject (OnMain)
- (void)performSelectorOnMainThread:(SEL)sel withObject:(id)obj waitUntilDone:(BOOL)wait;
@end
@interface NSNotification (Source)
@property(readonly) NSString *name;
@property(readonly) id object;
@end
extern NSString * const AVAudioSessionCategoryPlayback;
extern NSString * const AVAudioSessionInterruptionNotification;
extern NSString * const AVAudioSessionInterruptionTypeKey;
extern NSString * const AVAudioSessionInterruptionOptionKey;
extern NSString * const AVAudioSessionRouteChangeNotification;
extern NSString * const AVAudioSessionRouteChangeReasonKey;
@interface AVAudioSession : NSObject
+ (instancetype)sharedInstance;
- (BOOL)setCategory:(NSString *)category error:(NSError **)error;
- (BOOL)setActive:(BOOL)active error:(NSError **)error;
- (BOOL)setActive:(BOOL)active withOptions:(NSUInteger)options error:(NSError **)err;
@end
extern NSString * const MPMediaItemPropertyTitle;
extern NSString * const MPMediaItemPropertyPlaybackDuration;
extern NSString * const MPNowPlayingInfoPropertyElapsedPlaybackTime;
extern NSString * const MPNowPlayingInfoPropertyPlaybackRate;
@interface MPNowPlayingInfoCenter : NSObject
+ (instancetype)defaultCenter;
@property(copy) NSDictionary *nowPlayingInfo;
@end
@interface MPRemoteCommand : NSObject
- (void)addTarget:(id)target action:(SEL)selector;
- (void)removeTarget:(id)target;
@end
@interface MPSkipIntervalCommand : MPRemoteCommand
@property(copy) NSArray *preferredIntervals;
@end
@interface MPRemoteCommandCenter : NSObject
@property(readonly) MPRemoteCommand *changePlaybackPositionCommand;
+ (instancetype)sharedCommandCenter;
@property(readonly) MPRemoteCommand *playCommand, *pauseCommand, *togglePlayPauseCommand;
@property(readonly) MPSkipIntervalCommand *skipForwardCommand, *skipBackwardCommand;
@end
@interface PDFDocument : NSObject
- (instancetype)initWithURL:(NSURL *)url;
@property(readonly) NSUInteger pageCount;
@property(readonly,getter=isLocked) BOOL locked;
- (PDFPage *)pageAtIndex:(NSUInteger)i;
- (NSUInteger)indexForPage:(PDFPage *)page;
@end
@interface PDFSelection : NSObject
@property(readonly) NSString *string;
@end
@interface PDFView : UIView
@property(readonly) PDFSelection *currentSelection;
@property(nonatomic,strong) PDFDocument *document;
@property(nonatomic) BOOL autoScales;
@property(readonly) PDFPage *currentPage;
- (void)goToPage:(PDFPage *)page;
@end
extern NSString * const PDFViewPageChangedNotification;
@interface UIBarButtonItem : NSObject
- (instancetype)initWithTitle:(NSString *)title style:(NSInteger)style target:(id)target action:(SEL)action;
@end
@interface UINavigationItem : NSObject
@property(nonatomic,copy) NSArray *leftBarButtonItems;
@property(nonatomic,strong) UIBarButtonItem *rightBarButtonItem;
@end
@interface UIViewController (Books)
@property(nonatomic,copy) NSString *title;
@property(readonly) UINavigationItem *navigationItem;
@property(nonatomic) NSInteger modalPresentationStyle;
- (void)dismissViewControllerAnimated:(BOOL)flag completion:(void (^)(void))completion;
@end
typedef struct { double top,left,bottom,right; } UIEdgeInsets;
@interface UITapGestureRecognizer : NSObject
- (instancetype)initWithTarget:(id)target action:(SEL)action;
@property(nonatomic) BOOL cancelsTouchesInView;
@end
@interface UIView (Reading)
@property(readonly) UIEdgeInsets safeAreaInsets;
@property(nonatomic) BOOL userInteractionEnabled;
@end
@class UINavigationController;
@interface UIViewController (Reading)
@property(readonly) UINavigationController *navigationController;
- (void)viewDidLayoutSubviews;
@end
@interface UINavigationController : UIViewController
@property(nonatomic,getter=isNavigationBarHidden) BOOL navigationBarHidden;
- (void)setNavigationBarHidden:(BOOL)value animated:(BOOL)animated;
- (instancetype)initWithRootViewController:(UIViewController *)root;
@end
@interface NSNumber (Display)
@property(readonly) NSString *stringValue;
@end
@interface NSNotificationCenter (Books)
- (void)removeObserver:(id)observer name:(NSString *)name object:(id)object;
@end
#define MPChangePlaybackPositionCommandEvent MPRemoteCommandEvent
@interface MPRemoteCommandEvent : NSObject
@property(readonly) double positionTime;
@property(readonly) MPRemoteCommand *command;
@end
@interface UISwipeGestureRecognizer : NSObject
- (instancetype)initWithTarget:(id)target action:(SEL)action;
@property(nonatomic) NSUInteger direction;
@end
extern BOOL UIAccessibilityIsReduceMotionEnabled(void);
@interface UIView (Curl)
+ (void)transitionWithView:(UIView *)view duration:(double)duration options:(NSUInteger)options animations:(void (^)(void))animations completion:(void (^)(BOOL))completion;
- (void)addGestureRecognizer:(id)recognizer;
@end
@interface PDFView (Pages)
@property(nonatomic) NSInteger displayMode;
@property(readonly) double scaleFactor,scaleFactorForSizeToFit;
@end
@interface UITextField : UIView
@property(nonatomic) NSInteger keyboardType;
@property(nonatomic,copy) NSString *text;
@end
@interface UIAlertController (Pages)
- (void)addTextFieldWithConfigurationHandler:(void (^)(UITextField *))block;
@property(readonly) NSArray *textFields;
@end
@interface UINavigationItem (Pages)
@property(nonatomic,strong) UIBarButtonItem *leftBarButtonItem;
@end

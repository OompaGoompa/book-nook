// Included in NookMedia. Keep time on the native side while WebKit is suspended.
// Seal the batch being delivered, so later ticks cannot change its contents.
- (void)recordKey:(NSString *)key seconds:(double)seconds end:(double)end {
    if(!key || !(seconds>0) || !__builtin_isfinite(seconds))return;
    NSDictionary *state=[prefs() objectForKey:@"journey-v1"];
    NSMutableArray *rows=[NSMutableArray arrayWithArray:state[@"pending"]?:[NSMutableArray array]];
    if(rows.count){
        NSDictionary *last=rows[rows.count-1];
        double previous=[last[@"end"] doubleValue];
        if([key isEqualToString:last[@"key"]] && end>=previous &&
           end-seconds-previous<0.1 && [last[@"seconds"] doubleValue]<60){
            seconds+=[last[@"seconds"] doubleValue];
            [rows removeLastObject];
        }
    }
    [rows addObject:@{@"key":key,@"seconds":@(seconds),@"end":@(end)}];
    [prefs() setObject:@{@"pending":rows,@"out":state[@"out"]?:[NSDictionary dictionary]} forKey:@"journey-v1"];
}
- (NSDictionary *)takeTime:(NSString *)ack {
    if(!ack){[self sampleAudio];[self samplePage:nil];}
    NSDictionary *state=[prefs() objectForKey:@"journey-v1"];
    NSDictionary *out=state[@"out"];
    if(out[@"id"] && ![out[@"id"] isEqualToString:ack])return out;
    NSArray *pending=state[@"pending"];
    out=pending.count?@{@"id":[NSUUID UUID].UUIDString,@"rows":pending}:[NSDictionary dictionary];
    if(pending.count||ack)[prefs() setObject:@{@"pending":[NSMutableArray array],@"out":out} forKey:@"journey-v1"];
    return out;
}
// Negative means the session has qualified. A track change retains the
// listening gate, while pause, reader dismissal and inactivity reset it.
- (void)qualify:(double)seconds audio:(BOOL)audio end:(double)end {
    double pending=audio?self.listenWarmup:self.readWarmup;
    if(pending>=0){
        seconds+=pending;
        double next=seconds>=20?-1:seconds;
        if(audio)self.listenWarmup=next;else self.readWarmup=next;
        if(next>=0)return;
    }
    [self recordKey:audio?self.queue[0]:self.readingKey seconds:seconds end:end];
}
- (void)sampleAudio {
    if(!self.lastListen || !self.queue.count || !self.length || self.speed<=0)return;
    double current=now(), position=[self position];
    double elapsed=current-self.lastListen, played=(position-self.lastPosition)/self.speed;
    // Measure elapsed playback at the previous rate. Seek operations reset the baseline.
    if(elapsed>0 && played>0 && played<=elapsed+0.75)
        [self qualify:(played<elapsed?played:elapsed) audio:YES end:current];
    self.lastPosition=position;
    self.lastListen=current;
}
- (void)samplePage:(NSTimer *)timer {
    if(!self.readingKey||!self.lastRead)return;
    double current=now(), end=current<self.lastTouch+180?current:self.lastTouch+180;
    if(!self.inactive&&!self.lastListen && end>self.lastRead)
        [self qualify:end-self.lastRead audio:NO end:end];
    if(current>end)self.readWarmup=0;
    self.lastRead=current;
}

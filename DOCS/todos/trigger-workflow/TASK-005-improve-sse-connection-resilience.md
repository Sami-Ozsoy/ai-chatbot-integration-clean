# TASK-005: Improve SSE Connection Resilience and Error Handling

## Priority: MEDIUM 🟡
**Blocking**: No - Reliability improvement

## Context
During testing, the SSE connection dropped at 57% progress and had to reconnect. While the reconnection worked, we can improve the resilience and provide better error information to users.

## Current Issue
- Connection drops aren't communicated clearly to users
- No indication of connection health
- Reconnection happens silently without user awareness
- Max message limit (100) causes connection to close prematurely

## Files to Review
1. **Primary Files to Fix**:
   - `app/api/reports/[reportId]/stream/route.ts` (connection management)
   - `components/report-generator.tsx` (client-side error handling)

2. **Configuration Files**:
   - Check for SSE timeout configurations

## Technical Details

### Issue 1: Max Message Limit
```typescript
// Current in stream/route.ts
if (messageCount >= 100) {
  logger.info('STREAM', `Max messages (100) reached for report ${reportId}`);
  clearInterval(pollInterval);
  controller.close();
  return;
}
```

### Issue 2: No Connection Health Monitoring
The client doesn't know if the connection is healthy until it fails.

### Issue 3: Silent Reconnections
Users don't know when reconnection happens.

## Proposed Solutions

### Solution 1: Dynamic Message Limit Based on Task Duration
```typescript
// In stream/route.ts
const MAX_MESSAGES = 500; // Increase limit
const MAX_DURATION = 10 * 60 * 1000; // 10 minutes max

// Track start time
const startTime = Date.now();

// In polling loop
if (messageCount >= MAX_MESSAGES || (Date.now() - startTime) > MAX_DURATION) {
  logger.info('STREAM', `Stream limit reached: ${messageCount} messages, ${(Date.now() - startTime)/1000}s duration`);
  
  // Send completion message before closing
  controller.enqueue(encoder.encode(`data: ${JSON.stringify({
    type: 'stream-limit',
    message: 'Stream connection limit reached. Reconnecting...',
    canReconnect: true
  })}\n\n`));
  
  clearInterval(pollInterval);
  controller.close();
  return;
}
```

### Solution 2: Add Connection Health Monitoring
```typescript
// In report-generator.tsx
const [connectionHealth, setConnectionHealth] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('connecting');
const [lastMessageTime, setLastMessageTime] = useState<number>(Date.now());

// Monitor connection health
useEffect(() => {
  const healthCheck = setInterval(() => {
    const timeSinceLastMessage = Date.now() - lastMessageTime;
    
    if (timeSinceLastMessage > 15000) { // 15 seconds without message
      setConnectionHealth('error');
      console.warn('⚠️ [UI] No messages received for 15 seconds');
    } else if (timeSinceLastMessage > 10000) {
      setConnectionHealth('disconnected');
    }
  }, 5000);
  
  return () => clearInterval(healthCheck);
}, [lastMessageTime]);

// Show connection status in UI
{connectionHealth !== 'connected' && (
  <div className="connection-status">
    {connectionHealth === 'connecting' && '🔄 Connecting...'}
    {connectionHealth === 'disconnected' && '⚠️ Connection interrupted'}
    {connectionHealth === 'error' && '❌ Connection lost - Reconnecting...'}
  </div>
)}
```

### Solution 3: Improve Reconnection UX
```typescript
// In report-generator.tsx
eventSource.onerror = (error) => {
  console.error('❌ [UI] SSE connection error:', error);
  setConnectionHealth('error');
  
  // Show user-friendly message
  setConnectionMessage('Connection interrupted. Reconnecting...');
  
  // Exponential backoff for reconnection
  const backoffDelay = Math.min(1000 * Math.pow(2, retryCount), 30000);
  console.log(`🔄 [UI] Retrying in ${backoffDelay}ms...`);
  
  setTimeout(() => {
    setRetryCount(prev => prev + 1);
    setConnectionMessage(`Reconnection attempt ${retryCount + 1}...`);
    connect();
  }, backoffDelay);
};

// On successful reconnection
eventSource.onopen = () => {
  console.log('✅ [UI] SSE connection established');
  setConnectionHealth('connected');
  setRetryCount(0);
  
  if (wasReconnection) {
    setConnectionMessage('Connection restored! Resuming progress updates...');
    setTimeout(() => setConnectionMessage(''), 3000); // Clear after 3s
  }
};
```

### Solution 4: Add Keep-Alive Mechanism
```typescript
// In stream/route.ts
let lastActivityTime = Date.now();

// In polling loop
if (Date.now() - lastActivityTime > 10000) { // 10s without activity
  // Send keep-alive
  controller.enqueue(encoder.encode(`data: ${JSON.stringify({
    type: 'keep-alive',
    timestamp: new Date().toISOString()
  })}\n\n`));
  
  lastActivityTime = Date.now();
}
```

## Testing Instructions

1. **Test Long-Running Tasks**:
   - Create a task that runs for 5+ minutes
   - Verify connection stays alive
   - Check message limit handling

2. **Test Network Interruption**:
   - Use browser dev tools to throttle network
   - Simulate connection drops
   - Verify reconnection works with user feedback

3. **Test Connection Health Display**:
   - Monitor the connection status indicator
   - Verify it accurately reflects connection state

## Success Criteria
- ✅ Connection stays alive for tasks up to 10 minutes
- ✅ Clear user feedback when connection drops
- ✅ Successful automatic reconnection with status updates
- ✅ Connection health indicator in UI
- ✅ No premature connection closures due to message limits
- ✅ Keep-alive prevents timeout on slow tasks

## Time Estimate
**3-4 hours** including testing various failure scenarios

## Dependencies
- Works well with TASK-003 (deduplication) to reduce message count
- Independent of other tasks

## Notes for Engineer
- Consider using Server-Sent Events retry mechanisms
- Test with Chrome, Firefox, and Safari (different SSE implementations)
- Consider fallback to polling if SSE fails repeatedly
- Document the new connection limits and health monitoring
- Consider adding metrics for connection stability
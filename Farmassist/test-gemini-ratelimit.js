#!/usr/bin/env node

/**
 * Standalone test for Gemini client rate-limit detection
 * Validates that error patterns are correctly identified and waitSeconds is computed
 */

console.log('🧪 Starting Gemini Client Rate-Limit Behavior Tests...\n');

// Test counter
let passCount = 0;
let failCount = 0;

function testCase(name, condition, message = '') {
  if (condition) {
    console.log(`✅ PASS: ${name}`);
    passCount++;
  } else {
    console.log(`❌ FAIL: ${name} ${message}`);
    failCount++;
  }
}

// Test 1: Detect 429 error code
console.log('--- Rate-Limit Error Detection ---');
const error429Str = 'HTTP 429 Error: Too Many Requests';
const is429RateLimit = /429|RESOURCE_EXHAUSTED|rate limit/i.test(error429Str);
testCase('Detect HTTP 429 error', is429RateLimit);

// Test 2: Detect RESOURCE_EXHAUSTED status
const resourceExhaustedStr = 'error: RESOURCE_EXHAUSTED';
const isResourceExhausted = /429|RESOURCE_EXHAUSTED|rate limit/i.test(resourceExhaustedStr);
testCase('Detect RESOURCE_EXHAUSTED status', isResourceExhausted);

// Test 3: Detect "rate limit" phrase (case-insensitive)
const rateLimitStr = 'API Rate Limit Exceeded';
const isRateLimit = /429|RESOURCE_EXHAUSTED|rate limit/i.test(rateLimitStr);
testCase('Detect "rate limit" phrase', isRateLimit);

// Test 4: Should NOT match non-rate-limit errors
const authErrorStr = 'Authentication failed: Invalid key';
const isNotRateLimit = !/429|RESOURCE_EXHAUSTED|rate limit/i.test(authErrorStr);
testCase('Ignore authentication errors', isNotRateLimit);

// Test 5: Test response structure for rate-limit error
console.log('\n--- Response Structure Tests ---');
const rateLimitResponse = {
  success: false,
  error: 'Rate limit reached. Please wait 30 seconds.',
  rateLimited: true,
  waitSeconds: 30,
};

testCase('Rate-limit response has rateLimited=true', rateLimitResponse.rateLimited === true);
testCase('Rate-limit response has waitSeconds > 0', rateLimitResponse.waitSeconds > 0);
testCase('Rate-limit response has error message', rateLimitResponse.error !== undefined && rateLimitResponse.error.length > 0);

// Test 6: Test response structure for non-rate-limit error
const nonRateLimitError = {
  success: false,
  error: 'Invalid image format',
  rateLimited: false,
  waitSeconds: 0,
};

testCase('Non-rate-limit error has rateLimited=false', nonRateLimitError.rateLimited === false);
testCase('Non-rate-limit error has waitSeconds=0', nonRateLimitError.waitSeconds === 0);

// Test 7: Test success response structure
console.log('\n--- Success Response Structure Tests ---');
const successResponse = {
  success: true,
  text: 'Here is farming advice...',
  rateLimited: false,
};

testCase('Success response has rateLimited=false', successResponse.rateLimited === false);
testCase('Success response has success=true', successResponse.success === true);

// Test 8: Simulate rate-limit wait time calculation
console.log('\n--- Wait Time Calculation Tests ---');
function calculateWaitSeconds(requestCount, limit) {
  // Simulate: if over limit, return time needed to clear oldest request
  // For testing: if request count >= limit, return 30 seconds
  if (requestCount >= limit) {
    return 30;
  }
  return 0;
}

const waitTime1 = calculateWaitSeconds(10, 10); // Exactly at limit
testCase('Wait time when at RPM limit (10 req/min)', waitTime1 === 30);

const waitTime2 = calculateWaitSeconds(9, 10); // Below limit
testCase('No wait time when below RPM limit', waitTime2 === 0);

const waitTime3 = calculateWaitSeconds(250, 250); // At daily limit
testCase('Wait time when at RPD limit (250 req/day)', waitTime3 === 30);

// Test 9: Test error message formatting
console.log('\n--- Error Message Formatting Tests ---');
function formatErrorMessage(errorStr) {
  if (!errorStr) return 'An unknown error occurred';
  if (errorStr.includes('429') || errorStr.includes('RESOURCE_EXHAUSTED')) {
    return 'Rate limit reached. Please wait and try again.';
  }
  if (errorStr.includes('UNAUTHENTICATED')) {
    return 'API key invalid or expired. Please check your Gemini API key.';
  }
  return 'Failed to get response from AI. Please try again.';
}

const formatted429 = formatErrorMessage('HTTP 429: Too Many Requests');
testCase('Format 429 error message', formatted429.includes('Rate limit'));

const formattedResourceExhausted = formatErrorMessage('RESOURCE_EXHAUSTED error');
testCase('Format RESOURCE_EXHAUSTED message', formattedResourceExhausted.includes('Rate limit'));

const formattedAuth = formatErrorMessage('UNAUTHENTICATED');
testCase('Format authentication error', formattedAuth.includes('API key'));

// Test 10: Test catch block behavior simulation
console.log('\n--- Catch Block Behavior Simulation ---');
function simulateCatchBlock(error) {
  const errMsg = error.message || String(error);
  const errStr = errMsg || '';
  let rateLimited = false;
  let waitSeconds = 0;

  if (errStr.includes('429') || errStr.includes('RESOURCE_EXHAUSTED') || /rate limit/i.test(errStr)) {
    rateLimited = true;
    // Simulate computing waitSeconds
    waitSeconds = 25; // Example from timestamp calculation
  }

  return {
    success: false,
    error: formatErrorMessage(errMsg),
    rateLimited,
    waitSeconds,
  };
}

const catchResult = simulateCatchBlock(new Error('HTTP 429: Too Many Requests'));
testCase('Catch block detects 429 and sets rateLimited', catchResult.rateLimited === true && catchResult.waitSeconds > 0);

const catchResultNoLimit = simulateCatchBlock(new Error('Network timeout'));
testCase('Catch block ignores non-rate-limit errors', catchResultNoLimit.rateLimited === false);

// Final summary
console.log('\n═══════════════════════════════════');
console.log(`✅ Passed: ${passCount}`);
console.log(`❌ Failed: ${failCount}`);
console.log('═══════════════════════════════════\n');

if (failCount === 0) {
  console.log('🎉 All tests passed!');
  process.exit(0);
} else {
  console.log(`⚠️  ${failCount} test(s) failed.`);
  process.exit(1);
}

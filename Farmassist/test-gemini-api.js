#!/usr/bin/env node

import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Load environment variables from .env file
dotenv.config();

const API_KEY = process.env.VITE_GEMINI_API_KEY;

async function testGeminiAPI() {
  if (!API_KEY) {
    console.error('❌ VITE_GEMINI_API_KEY is not set in .env file');
    process.exit(1);
  }

  try {
    console.log('🤖 Testing Gemini API...');
    console.log(`📍 Using API key: ${API_KEY.substring(0, 8)}...`);
    
    const client = new GoogleGenerativeAI(API_KEY);
    const model = client.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // Enforce timeout by racing against a timeout promise
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Request timed out after 5000ms')), 5000)
    );

    try {
      const result = await Promise.race([
        model.generateContent('Say hello in one word'),
        timeoutPromise
      ]);
      const responseText = result.response.text();
      
      console.log(`✅ Gemini API is working!`);
      console.log(`   🤖 Response: "${responseText}"`);
      console.log(`   📊 Model: gemini-1.5-flash`);
      process.exit(0);
    } catch (innerError) {
      throw innerError;
    }
  } catch (error) {
    const errorMsg = error.message || String(error);

    if (errorMsg.includes('AbortError') || errorMsg.includes('timeout')) {
      console.error('❌ Gemini API request timed out (5 seconds)');
      console.error('   Check your internet connection');
    } else if (errorMsg.includes('401') || errorMsg.includes('UNAUTHENTICATED')) {
      console.error('❌ Invalid Gemini API key');
      console.error('   Please check your VITE_GEMINI_API_KEY in .env file');
      console.error('   Get a key from https://ai.google.dev/');
    } else if (errorMsg.includes('429') || errorMsg.includes('RESOURCE_EXHAUSTED')) {
      console.warn('⚠️  Gemini API rate limit exceeded');
      console.warn('   Free tier: 10 requests per minute (RPM), 250 requests per day (RPD)');
      console.warn('   Please wait before making more requests');
    } else if (errorMsg.includes('SAFETY') || errorMsg.includes('safety')) {
      console.error('❌ Gemini API rejected request due to safety guidelines');
      console.error('   The content was blocked by safety filters');
    } else if (errorMsg.includes('network') || errorMsg.includes('Network') || errorMsg.includes('fetch')) {
      console.error('❌ Network error connecting to Gemini API');
      console.error('   Check your internet connection');
    } else {
      console.error('❌ Gemini API error');
      console.error(`   ${errorMsg}`);
    }
    process.exit(1);
  }
}

testGeminiAPI();

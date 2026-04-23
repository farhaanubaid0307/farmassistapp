#!/usr/bin/env node

import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

const API_KEY = process.env.VITE_OPENWEATHER_API_KEY;

async function testOpenWeatherAPI() {
  if (!API_KEY) {
    console.error('❌ VITE_OPENWEATHER_API_KEY is not set in .env file');
    process.exit(1);
  }

  try {
    console.log('🌍 Testing OpenWeather API...');
    console.log(`📍 Using API key: ${API_KEY.substring(0, 8)}...`);

    const url = `https://api.openweathermap.org/data/2.5/weather?q=London&appid=${API_KEY}&units=metric`;
    
    // Use AbortController for proper timeout handling
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    
    const response = await fetch(url, {
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);

    const data = await response.json();

    if (response.status === 200) {
      console.log(`✅ OpenWeather API is working!`);
      console.log(`   📊 Current weather in ${data.name}: ${data.main.temp}°C`);
      console.log(`   🌤️  Conditions: ${data.weather[0].main} - ${data.weather[0].description}`);
      process.exit(0);
    } else if (response.status === 401) {
      console.error('❌ Invalid API key for OpenWeather API');
      console.error('   Please check your VITE_OPENWEATHER_API_KEY in .env file');
      process.exit(1);
    } else if (response.status === 429) {
      console.warn('⚠️  OpenWeather API rate limit exceeded');
      console.warn('   Please wait before making more requests');
      process.exit(1);
    } else {
      console.error(`❌ OpenWeather API error: ${response.status}`);
      console.error(`   Response: ${JSON.stringify(data)}`);
      process.exit(1);
    }
  } catch (error) {
    if (error.name === 'AbortError' || error.code === 'ETIMEDOUT') {
      console.error('❌ OpenWeather API request timed out');
      console.error('   Check your internet connection');
    } else {
      console.error('❌ Failed to connect to OpenWeather API');
      console.error(`   Error: ${error.message}`);
    }
    process.exit(1);
  }
}

testOpenWeatherAPI();

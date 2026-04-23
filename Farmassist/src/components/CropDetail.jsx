import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import crops from '../data/cropDatabase';
import { getText } from '../data/translations';

// ThumbnailImage component with fallback icon
function ThumbnailImage({ src, alt }) {
  const [hasError, setHasError] = React.useState(false);

  if (!src || hasError) {
    return (
      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded flex-shrink-0 bg-gray-200 flex items-center justify-center text-gray-500">
        🌾
      </div>
    );
  }

  return (
    <img 
      src={src} 
      alt={alt} 
      className="w-10 h-10 sm:w-12 sm:h-12 rounded object-cover flex-shrink-0"
      onError={() => setHasError(true)}
    />
  );
}

export default function CropDetail({ setPage, farm, selectedCropId, setSelectedCropId, lang = 'english' }) {
  // Guard: Ensure farm and crops exist
  if (!farm?.crops || farm.crops.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-4 sm:p-6">
        <button
          onClick={() => setPage('dashboard')}
          className="w-full sm:w-auto mb-6 px-4 py-3 min-h-[44px] bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition font-semibold text-base"
        >
          ← Back to Dashboard
        </button>
        <div className="card bg-white p-3 sm:p-4 text-xs sm:text-sm border-l-4 border-warning-500">
          {getText(lang, 'dashboard.noCropsAvailable')}
        </div>
      </div>
    );
  }

  const currentCrop = farm.crops.find(c => String(c.id) === String(selectedCropId)) || farm.crops[0];
  
  // Look up crop details from database using cropKey
  const crop = currentCrop?.cropKey ? crops[currentCrop.cropKey] : null;

  // Guard: Ensure crop data is available
  if (!currentCrop || !crop) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-4 sm:p-6">
        <button
          onClick={() => setPage('dashboard')}
          className="w-full sm:w-auto mb-6 px-4 py-3 min-h-[44px] bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition font-semibold text-base"
        >
          ← Back to Dashboard
        </button>
        <div className="bg-white rounded-xl shadow-lg p-6">
          <p className="text-gray-700">{getText(lang, 'cropDetail.noCropSelected')}</p>
        </div>
      </div>
    );
  }

  const handleCropChange = (e) => {
    const selectedValue = e.target.value;
    const cropFromFarm = farm.crops.find(c => String(c.id) === selectedValue);
    if (cropFromFarm) {
      setSelectedCropId(selectedValue);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-4 sm:p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header with back button and crop selector */}
        <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row gap-2 sm:gap-4 items-start">
          <button
            onClick={() => setPage('dashboard')}
            className="w-full sm:w-auto px-4 py-3 min-h-[44px] bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition font-semibold text-base"
          >
            ← Back
          </button>
          <select
            value={currentCrop.id}
            onChange={handleCropChange}
            className="w-full sm:w-auto px-4 py-3 min-h-[44px] border-2 border-primary-300 rounded-lg focus:outline-none focus:border-primary-600 font-semibold"
          >
            {farm.crops && farm.crops.length > 0 ? (
              farm.crops.map((c) => (
                <option key={c.id} value={c.id}>
                  {crops[c.cropKey]?.name || `${c.cropKey} (Unknown)`}
                </option>
              ))
            ) : (
              <option disabled>{getText(lang, 'common.noCropsSelected')}</option>
            )}
          </select>
        </div>

        {/* Crop Details Content */}
        <div className="space-y-6">
          {/* Overview Card */}
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-primary-500">
            <h2 className="text-2xl font-bold text-primary-800 mb-4">{crop.name}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600 font-medium">{getText(lang, 'cropDetail.season')}</p>
                <p className="text-lg font-semibold text-gray-800">{crop.season}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 font-medium">{getText(lang, 'cropDetail.daysToMaturity')}</p>
                <p className="text-lg font-semibold text-gray-800">{crop.harvest?.daysToMaturity} days</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 font-medium">{getText(lang, 'cropDetail.temperature')}</p>
                <p className="text-lg font-semibold text-gray-800">{crop.tempRange?.[0]}°C - {crop.tempRange?.[1]}°C</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 font-medium">{getText(lang, 'cropDetail.water')}</p>
                <p className="text-lg font-semibold text-gray-800">{crop.waterNeeds}</p>
              </div>
            </div>
          </div>

          {/* Pests Section */}
          <div className="mt-6 sm:mt-8">
            <h3 className="text-lg sm:text-xl font-semibold text-gray-800 mb-4">{getText(lang, 'cropDetail.pests') || 'Pests'}</h3>
            {crop.pests && crop.pests.length > 0 ? (
              <div className="space-y-3 sm:space-y-4">
                {crop.pests.map((pest, idx) => (
                  <div key={idx} className="bg-orange-50 rounded-lg p-3 sm:p-4 border-l-4 border-orange-500 flex items-start gap-3">
                    <ThumbnailImage src={pest.image} alt={pest.name} />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-gray-800">{pest.name}</h4>
                      <p className="text-xs sm:text-sm text-gray-600 mt-1"><strong>{getText(lang, 'cropDetail.identification') || 'Identification'}:</strong> {pest.identification}</p>
                      <p className="text-xs sm:text-sm text-gray-600 mt-1"><strong>{getText(lang, 'cropDetail.prevention') || 'Prevention'}:</strong> {pest.prevention}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">{getText(lang, 'cropDetail.noPests') || 'No pest information available'}</p>
            )}
          </div>

          {/* Diseases Section */}
          <div className="mt-6 sm:mt-8">
            <h3 className="text-lg sm:text-xl font-semibold text-gray-800 mb-4">{getText(lang, 'cropDetail.diseases') || 'Diseases'}</h3>
            {crop.diseases && crop.diseases.length > 0 ? (
              <div className="space-y-3 sm:space-y-4">
                {crop.diseases.map((disease, idx) => (
                  <div key={idx} className="bg-red-50 rounded-lg p-3 sm:p-4 border-l-4 border-red-500 flex items-start gap-3">
                    <ThumbnailImage src={disease.image} alt={disease.name} />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-gray-800">{disease.name}</h4>
                      <p className="text-xs sm:text-sm text-gray-600 mt-1"><strong>{getText(lang, 'cropDetail.symptoms') || 'Symptoms'}:</strong> {disease.symptoms}</p>
                      <p className="text-xs sm:text-sm text-gray-600 mt-1"><strong>{getText(lang, 'cropDetail.treatment') || 'Treatment'}:</strong> {disease.treatment}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">{getText(lang, 'cropDetail.noDiseases') || 'No disease information available'}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

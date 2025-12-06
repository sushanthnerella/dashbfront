import { useState, useEffect } from 'react';
import { Settings, Type, Palette, Monitor, Save, RotateCcw, Globe, Bell, Lock, Database } from 'lucide-react';

interface SettingsViewProps {
  appSettings: AppSettings;
  setAppSettings: (settings: AppSettings) => void;
}

export interface AppSettings {
  fontSize: 'small' | 'medium' | 'large';
  theme: 'gold-vintage' | 'blue-modern' | 'green-nature' | 'purple-luxury';
  accentColor: string;
  glowIntensity: 'low' | 'medium' | 'high';
  autoSave: boolean;
  notifications: boolean;
  language: string;
}

const THEME_PRESETS = {
  'gold-vintage': {
    name: 'Gold Vintage (Default)',
    accent: '#D4A574',
    description: 'Classic ophthalmology theme with warm gold accents'
  },
  'blue-modern': {
    name: 'Blue Modern',
    accent: '#4A9EFF',
    description: 'Contemporary medical interface with cool blue tones'
  },
  'green-nature': {
    name: 'Green Nature',
    accent: '#4CAF50',
    description: 'Calming green palette for reduced eye strain'
  },
  'purple-luxury': {
    name: 'Purple Luxury',
    accent: '#9C27B0',
    description: 'Premium look with elegant purple highlights'
  }
};

export function SettingsView({ appSettings, setAppSettings }: SettingsViewProps) {
  const [settings, setSettings] = useState<AppSettings>(appSettings);
  const [hasChanges, setHasChanges] = useState(false);

  // Sync with parent settings when they change
  useEffect(() => {
    setSettings(appSettings);
    setHasChanges(false);
  }, [appSettings]);

  const updateSetting = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const handleSave = () => {
    setAppSettings(settings);
    setHasChanges(false);
    // Show success message
    alert('Settings saved successfully!');
  };

  const handleReset = () => {
    const defaultSettings: AppSettings = {
      fontSize: 'medium',
      theme: 'gold-vintage',
      accentColor: '#D4A574',
      glowIntensity: 'high',
      autoSave: true,
      notifications: true,
      language: 'en'
    };
    setSettings(defaultSettings);
    setHasChanges(true);
  };

  return (
    <div className="min-h-screen p-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-white text-3xl mb-2">Settings</h1>
          <p className="text-[#B8B8B8]">Customize your dashboard experience</p>
        </div>
        <div className="flex gap-3">
          {hasChanges && (
            <button
              onClick={handleReset}
              className="px-4 py-2 bg-[#1a1a1a] text-white border border-[#2a2a2a] rounded-lg hover:bg-[#2a2a2a] transition-colors font-semibold flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={!hasChanges}
            className={`px-4 py-2 rounded-lg font-semibold flex items-center gap-2 transition-colors ${
              hasChanges
                ? 'text-[#0a0a0a] hover:opacity-90'
                : 'bg-[#2a2a2a] text-[#8B8B8B] cursor-not-allowed'
            }`}
            style={hasChanges ? { backgroundColor: appSettings.accentColor } : {}}
          >
            <Save className="w-4 h-4" />
            Save Changes
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Appearance */}
        <div className="lg:col-span-2 space-y-6">
          {/* Theme Selection */}
          <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-6 shadow-lg shadow-[#D4A574]/10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-[#D4A574] bg-opacity-20 flex items-center justify-center">
                <Palette className="w-5 h-5 text-[#D4A574]" />
              </div>
              <div>
                <h3 className="text-white">Theme & Colors</h3>
                <p className="text-[#8B8B8B] text-xs">Select your preferred color scheme</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(THEME_PRESETS).map(([key, theme]) => (
                <button
                  key={key}
                  onClick={() => {
                    updateSetting('theme', key as any);
                    updateSetting('accentColor', theme.accent);
                  }}
                  className={`p-4 rounded-lg border-2 transition-all text-left ${
                    settings.theme === key
                      ? 'border-[#D4A574] bg-[#D4A574] bg-opacity-10'
                      : 'border-[#2a2a2a] bg-[#1a1a1a] hover:border-[#3a3a3a]'
                  }`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div
                      className="w-8 h-8 rounded-full"
                      style={{ backgroundColor: theme.accent }}
                    />
                    <span className="text-white font-semibold">{theme.name}</span>
                  </div>
                  <p className="text-[#8B8B8B] text-xs">{theme.description}</p>
                </button>
              ))}
            </div>

            {/* Custom Accent Color */}
            <div className="mt-4 p-4 bg-[#1a1a1a] rounded-lg border border-[#2a2a2a]">
              <label className="text-white text-sm mb-2 block">Custom Accent Color</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={settings.accentColor}
                  onChange={(e) => updateSetting('accentColor', e.target.value)}
                  className="w-16 h-10 rounded border border-[#2a2a2a] bg-[#0a0a0a] cursor-pointer"
                />
                <input
                  type="text"
                  value={settings.accentColor}
                  onChange={(e) => updateSetting('accentColor', e.target.value)}
                  className="flex-1 px-4 py-2 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-white text-xs focus:border-[#D4A574] focus:ring-1 focus:ring-[#D4A574] transition-all"
                  placeholder="#D4A574"
                />
              </div>
            </div>
          </div>

          {/* Font Size */}
          <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-6 shadow-lg shadow-[#D4A574]/10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-[#D4A574] bg-opacity-20 flex items-center justify-center">
                <Type className="w-5 h-5 text-[#D4A574]" />
              </div>
              <div>
                <h3 className="text-white">Typography</h3>
                <p className="text-[#8B8B8B] text-xs">Adjust text size for better readability</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-[#B8B8B8] text-xs mb-2 block">Base Font Size</label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: 'small', label: 'Small', size: '10px' },
                    { value: 'medium', label: 'Medium', size: '12px' },
                    { value: 'large', label: 'Large', size: '14px' }
                  ].map((option) => (
                    <button
                      key={option.value}
                      onClick={() => updateSetting('fontSize', option.value as any)}
                      className={`p-3 rounded-lg border transition-all ${
                        settings.fontSize === option.value
                          ? 'border-[#D4A574] bg-[#D4A574] bg-opacity-10 text-white'
                          : 'border-[#2a2a2a] bg-[#1a1a1a] text-[#8B8B8B] hover:border-[#3a3a3a]'
                      }`}
                    >
                      <div className="text-sm mb-1">{option.label}</div>
                      <div className="text-xs opacity-60">{option.size}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Preview */}
              <div className="p-4 bg-[#1a1a1a] rounded-lg border border-[#2a2a2a]">
                <p className="text-[#8B8B8B] text-xs mb-2">Preview:</p>
                <p
                  className="text-white"
                  style={{
                    fontSize: settings.fontSize === 'small' ? '10px' : settings.fontSize === 'large' ? '14px' : '12px'
                  }}
                >
                  The quick brown fox jumps over the lazy dog. Patient examination results show normal retinal function.
                </p>
              </div>
            </div>
          </div>

          {/* Visual Effects */}
          <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-6 shadow-lg shadow-[#D4A574]/10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-[#D4A574] bg-opacity-20 flex items-center justify-center">
                <Monitor className="w-5 h-5 text-[#D4A574]" />
              </div>
              <div>
                <h3 className="text-white">Visual Effects</h3>
                <p className="text-[#8B8B8B] text-xs">Control glow and animation intensity</p>
              </div>
            </div>

            <div>
              <label className="text-[#B8B8B8] text-xs mb-2 block">Glow Intensity</label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { value: 'low', label: 'Low', opacity: '5%' },
                  { value: 'medium', label: 'Medium', opacity: '10%' },
                  { value: 'high', label: 'High', opacity: '20%' }
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => updateSetting('glowIntensity', option.value as any)}
                    className={`p-3 rounded-lg border transition-all ${
                      settings.glowIntensity === option.value
                        ? 'border-[#D4A574] bg-[#D4A574] bg-opacity-10 text-white'
                        : 'border-[#2a2a2a] bg-[#1a1a1a] text-[#8B8B8B] hover:border-[#3a3a3a]'
                    }`}
                  >
                    <div className="text-sm mb-1">{option.label}</div>
                    <div className="text-xs opacity-60">{option.opacity}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Glow Preview */}
            <div className="mt-4 p-4 bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] flex items-center justify-center">
              <div
                className={`w-24 h-24 rounded-lg bg-[#D4A574] flex items-center justify-center transition-all`}
                style={{
                  boxShadow: `0 0 ${
                    settings.glowIntensity === 'low' ? '10px' : settings.glowIntensity === 'high' ? '30px' : '20px'
                  } rgba(212, 165, 116, ${
                    settings.glowIntensity === 'low' ? '0.3' : settings.glowIntensity === 'high' ? '0.6' : '0.4'
                  })`
                }}
              >
                <span className="text-[#0a0a0a] font-semibold">Glow</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Preferences */}
        <div className="space-y-6">
          {/* General Settings */}
          <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-6 shadow-lg shadow-[#D4A574]/10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-[#D4A574] bg-opacity-20 flex items-center justify-center">
                <Settings className="w-5 h-5 text-[#D4A574]" />
              </div>
              <div>
                <h3 className="text-white">General</h3>
                <p className="text-[#8B8B8B] text-xs">Application preferences</p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Auto Save */}
              <div className="flex items-center justify-between p-3 bg-[#1a1a1a] rounded-lg border border-[#2a2a2a]">
                <div className="flex items-center gap-3">
                  <Database className="w-4 h-4 text-[#8B8B8B]" />
                  <div>
                    <p className="text-white text-sm">Auto Save</p>
                    <p className="text-[#8B8B8B] text-xs">Save changes automatically</p>
                  </div>
                </div>
                <button
                  onClick={() => updateSetting('autoSave', !settings.autoSave)}
                  className={`w-12 h-6 rounded-full transition-all relative ${
                    settings.autoSave ? 'bg-[#D4A574]' : 'bg-[#2a2a2a]'
                  }`}
                >
                  <div
                    className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                      settings.autoSave ? 'left-7' : 'left-1'
                    }`}
                  />
                </button>
              </div>

              {/* Notifications */}
              <div className="flex items-center justify-between p-3 bg-[#1a1a1a] rounded-lg border border-[#2a2a2a]">
                <div className="flex items-center gap-3">
                  <Bell className="w-4 h-4 text-[#8B8B8B]" />
                  <div>
                    <p className="text-white text-sm">Notifications</p>
                    <p className="text-[#8B8B8B] text-xs">Show system alerts</p>
                  </div>
                </div>
                <button
                  onClick={() => updateSetting('notifications', !settings.notifications)}
                  className={`w-12 h-6 rounded-full transition-all relative ${
                    settings.notifications ? 'bg-[#D4A574]' : 'bg-[#2a2a2a]'
                  }`}
                >
                  <div
                    className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                      settings.notifications ? 'left-7' : 'left-1'
                    }`}
                  />
                </button>
              </div>

              {/* Language */}
              <div className="p-3 bg-[#1a1a1a] rounded-lg border border-[#2a2a2a]">
                <div className="flex items-center gap-3 mb-2">
                  <Globe className="w-4 h-4 text-[#8B8B8B]" />
                  <p className="text-white text-sm">Language</p>
                </div>
                <select
                  value={settings.language}
                  onChange={(e) => updateSetting('language', e.target.value)}
                  className="w-full px-3 py-2 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-white text-xs focus:border-[#D4A574] focus:ring-1 focus:ring-[#D4A574] transition-all"
                  style={{ fontSize: '11px' }}
                >
                  <option value="en">English</option>
                  <option value="es">Español</option>
                  <option value="fr">Français</option>
                  <option value="de">Deutsch</option>
                  <option value="hi">हिन्दी</option>
                  <option value="zh">中文</option>
                </select>
              </div>
            </div>
          </div>

          {/* Security */}
          <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-6 shadow-lg shadow-[#D4A574]/10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-red-400 bg-opacity-20 flex items-center justify-center">
                <Lock className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <h3 className="text-white">Security</h3>
                <p className="text-[#8B8B8B] text-xs">Account protection</p>
              </div>
            </div>

            <div className="space-y-3">
              <button className="w-full p-3 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-left hover:bg-[#2a2a2a] transition-colors">
                <p className="text-white text-sm mb-1">Change Password</p>
                <p className="text-[#8B8B8B] text-xs">Update your account password</p>
              </button>
              <button className="w-full p-3 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-left hover:bg-[#2a2a2a] transition-colors">
                <p className="text-white text-sm mb-1">Two-Factor Auth</p>
                <p className="text-[#8B8B8B] text-xs">Add extra layer of security</p>
              </button>
              <button className="w-full p-3 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-left hover:bg-[#2a2a2a] transition-colors">
                <p className="text-white text-sm mb-1">Session History</p>
                <p className="text-[#8B8B8B] text-xs">View login activity</p>
              </button>
            </div>
          </div>

          {/* About */}
          <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-6 shadow-lg shadow-[#D4A574]/10">
            <h3 className="text-white mb-4">About</h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#8B8B8B]">Version:</span>
                <span className="text-white">1.0.0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8B8B8B]">Build:</span>
                <span className="text-white">2024.01.18</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8B8B8B]">Environment:</span>
                <span className="text-white">Production</span>
              </div>
            </div>
            <button className="w-full mt-4 px-4 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-white text-xs hover:bg-[#2a2a2a] transition-colors">
              Check for Updates
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
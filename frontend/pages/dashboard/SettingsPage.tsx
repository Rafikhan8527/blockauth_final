// pages/dashboard/SettingsPage.tsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  User, Wallet, Shield, 
  Trash2, Copy, CheckCheck, 
  AlertCircle, Loader2, Key,
  Eye, EyeOff, Save, LogOut,
  ExternalLink, Clock, Camera, Upload as UploadIcon, X
} from 'lucide-react';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { useAuth } from '../../AuthContext';
import { supabase } from '../../supabase';
import { motion, AnimatePresence } from 'framer-motion';

type SettingsTab = 'profile' | 'wallets' | 'security';

interface WalletRecord {
  id: number;
  wallet_address: string;
  wallet_type: string;
  verified_at: string;
  last_used_at: string;
  is_active: boolean;
}

const SettingsPage: React.FC = () => {
  const { user, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Profile state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [hasProfile, setHasProfile] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  
  // Wallets state
  const [wallets, setWallets] = useState<WalletRecord[]>([]);
  const [walletsLoading, setWalletsLoading] = useState(false);
  const [copiedWallet, setCopiedWallet] = useState<string | null>(null);
  const [disconnectingId, setDisconnectingId] = useState<number | null>(null);
  
  // Security state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  
  // Messages
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Load user data
  useEffect(() => {
    loadUserData();
    loadWallets();
  }, [user]);

  const loadUserData = async () => {
    if (!user) return;
    
    setLoading(true);
    setEmail(user.email || '');
    
    // Load profile from profiles table
    const { data, error } = await supabase
      .from('profiles')
      .select('first_name, last_name, avatar_url')
      .eq('id', user.id)
      .maybeSingle();
    
    if (data && !error) {
      setFirstName(data.first_name || '');
      setLastName(data.last_name || '');
      setAvatarUrl(data.avatar_url || null);
      setAvatarPreview(data.avatar_url || null);
      setHasProfile(true);
    }
    
    setLoading(false);
  };

  const loadWallets = async () => {
    if (!user) return;
    
    setWalletsLoading(true);
    
    const { data, error } = await supabase
      .from('wallet_ownership')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .order('verified_at', { ascending: false });
    
    if (!error && data) {
      setWallets(data);
    }
    
    setWalletsLoading(false);
  };

  const handleCopyWallet = (address: string) => {
    navigator.clipboard.writeText(address);
    setCopiedWallet(address);
    setTimeout(() => setCopiedWallet(null), 2000);
  };

  const handleDisconnectWallet = async (wallet: WalletRecord) => {
    setDisconnectingId(wallet.id);
    
    const { error } = await supabase
      .from('wallet_ownership')
      .update({ is_active: false })
      .eq('id', wallet.id)
      .eq('user_id', user?.id);
    
    setDisconnectingId(null);
    
    if (error) {
      setMessage({ type: 'error', text: 'Failed to disconnect wallet' });
    } else {
      setMessage({ type: 'success', text: 'Wallet disconnected successfully' });
      loadWallets();
    }
    
    setTimeout(() => setMessage(null), 3000);
  };

  // Upload avatar to Supabase Storage
  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setMessage({ type: 'error', text: 'Please upload an image file' });
      setTimeout(() => setMessage(null), 3000);
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'Image must be less than 2MB' });
      setTimeout(() => setMessage(null), 3000);
      return;
    }

    setUploadingAvatar(true);

    try {
      // Create preview
      const previewUrl = URL.createObjectURL(file);
      setAvatarPreview(previewUrl);

      // Upload to Supabase Storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-${Date.now()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      // Update profile with avatar URL
      const { error: updateError } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          avatar_url: publicUrl,
          updated_at: new Date().toISOString()
        });

      if (updateError) throw updateError;

      setAvatarUrl(publicUrl);
      setMessage({ type: 'success', text: 'Profile picture updated!' });
      
    } catch (error: any) {
      console.error('Upload error:', error);
      setMessage({ type: 'error', text: error.message || 'Failed to upload image' });
    } finally {
      setUploadingAvatar(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  // Remove avatar
  const handleRemoveAvatar = async () => {
    if (!user) return;

    setUploadingAvatar(true);

    try {
      // Update profile to remove avatar URL
      const { error: updateError } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          avatar_url: null,
          updated_at: new Date().toISOString()
        });

      if (updateError) throw updateError;

      setAvatarUrl(null);
      setAvatarPreview(null);
      setMessage({ type: 'success', text: 'Profile picture removed' });
      
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to remove image' });
    } finally {
      setUploadingAvatar(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    
    setSaving(true);
    
    const profileData = {
      id: user.id,
      first_name: firstName,
      last_name: lastName,
      avatar_url: avatarUrl,
      updated_at: new Date().toISOString()
    };
    
    let error;
    
    if (hasProfile) {
      const result = await supabase
        .from('profiles')
        .update(profileData)
        .eq('id', user.id);
      error = result.error;
    } else {
      const result = await supabase
        .from('profiles')
        .insert({
          ...profileData,
          created_at: new Date().toISOString()
        });
      error = result.error;
      if (!error) setHasProfile(true);
    }
    
    if (error) {
      setMessage({ type: 'error', text: error.message });
    } else {
      setMessage({ type: 'success', text: 'Profile updated successfully' });
    }
    
    setSaving(false);
    setTimeout(() => setMessage(null), 3000);
  };

  const handleUpdatePassword = async () => {
    setPasswordError(null);
    setPasswordSuccess(null);
    
    if (!currentPassword) {
      setPasswordError('Current password is required');
      return;
    }
    if (!newPassword) {
      setPasswordError('New password is required');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match');
      return;
    }
    
    setUpdatingPassword(true);
    
    const { error } = await supabase.auth.updateUser({ 
      password: newPassword 
    });
    
    if (error) {
      setPasswordError(error.message);
    } else {
      setPasswordSuccess('Password updated successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }
    
    setUpdatingPassword(false);
    setTimeout(() => {
      setPasswordError(null);
      setPasswordSuccess(null);
    }, 3000);
  };

  const tabs = [
    { id: 'profile' as const, label: 'Profile', icon: User },
    { id: 'wallets' as const, label: 'Wallets', icon: Wallet },
    { id: 'security' as const, label: 'Security', icon: Shield },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-slate-500 font-mono">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-slate-400 mt-1">Manage your account, wallets, and security preferences.</p>
      </div>

      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`p-3 rounded-xl border ${
              message.type === 'success' 
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                : 'bg-red-500/10 border-red-500/20 text-red-400'
            }`}
          >
            {message.text}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="md:col-span-1">
          <div className="bg-slate-900/40 backdrop-blur-sm border border-slate-800/50 rounded-xl p-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                  }`}
                >
                  <Icon size={18} />
                  {tab.label}
                  {tab.id === 'wallets' && wallets.length > 0 && (
                    <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded-full bg-slate-700 text-slate-300">
                      {wallets.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="md:col-span-3">
          <AnimatePresence mode="wait">
            {activeTab === 'profile' && (
              <motion.div
                key="profile"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <Card>
                  <div className="flex items-start justify-between mb-6">
                    <div>
                      <h3 className="text-lg font-medium text-white">Profile Information</h3>
                      <p className="text-sm text-slate-500">Update your account details and profile picture.</p>
                    </div>
                    <Badge variant="info">
                      {hasProfile ? 'Profile Saved' : 'New Profile'}
                    </Badge>
                  </div>

                  {/* Avatar Section */}
                  <div className="flex flex-col items-center justify-center mb-8">
                    <div className="relative group">
                      <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-3xl font-bold text-white ring-4 ring-slate-900 overflow-hidden">
                        {avatarPreview ? (
                          <img 
                            src={avatarPreview} 
                            alt="Profile" 
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          `${firstName?.[0]?.toUpperCase() || email?.[0]?.toUpperCase() || 'U'}${lastName?.[0]?.toUpperCase() || ''}`
                        )}
                      </div>
                      
                      {/* Upload Overlay */}
                      <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploadingAvatar}
                          className="p-2 bg-white/20 rounded-full hover:bg-white/30 transition-colors"
                        >
                          <Camera size={20} className="text-white" />
                        </button>
                      </div>
                      
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        className="hidden"
                      />
                    </div>
                    
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploadingAvatar}
                        className="px-3 py-1.5 text-xs bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-400 rounded-lg transition-colors flex items-center gap-1"
                      >
                        {uploadingAvatar ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <UploadIcon size={12} />
                        )}
                        {uploadingAvatar ? 'Uploading...' : 'Upload'}
                      </button>
                      {(avatarUrl || avatarPreview) && (
                        <button
                          onClick={handleRemoveAvatar}
                          disabled={uploadingAvatar}
                          className="px-3 py-1.5 text-xs bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-colors flex items-center gap-1"
                        >
                          <Trash2 size={12} />
                          Remove
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 mt-2">JPG, PNG, GIF up to 2MB</p>
                  </div>

                  <div className="grid gap-6">
                    <div className="grid grid-cols-2 gap-4">
                      <Input
                        label="First Name"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Enter first name"
                      />
                      <Input
                        label="Last Name"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Enter last name"
                      />
                    </div>
                    
                    <div className="pt-4 flex justify-end">
                      <Button onClick={handleSaveProfile} disabled={saving}>
                        {saving ? <Loader2 size={16} className="animate-spin mr-2" /> : <Save size={16} className="mr-2" />}
                        Save Changes
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            )}

            {activeTab === 'wallets' && (
              <motion.div
                key="wallets"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <Card>
                  <div className="mb-6">
                    <h3 className="text-lg font-medium text-white">Connected Wallets</h3>
                    <p className="text-sm text-slate-500">Web3 wallets linked to your account.</p>
                  </div>

                  {walletsLoading ? (
                    <div className="text-center py-8">
                      <Loader2 size={24} className="animate-spin text-indigo-400 mx-auto" />
                    </div>
                  ) : wallets.length === 0 ? (
                    <div className="text-center py-8">
                      <Wallet size={32} className="text-slate-700 mx-auto mb-3" />
                      <p className="text-sm text-slate-500">No wallets connected</p>
                      <p className="text-xs text-slate-600 mt-1">Go to Upload page to connect a wallet</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {wallets.map((wallet) => (
                        <div
                          key={wallet.id}
                          className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 flex items-center justify-between flex-wrap gap-3 hover:border-indigo-500/30 transition-all"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/20 flex items-center justify-center">
                              <Wallet className="text-indigo-400" size={18} />
                            </div>
                            <div>
                              <code className="text-sm font-mono text-white">
                                {wallet.wallet_address.substring(0, 8)}...
                                {wallet.wallet_address.substring(36)}
                              </code>
                              <div className="flex items-center gap-3 mt-1">
                                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                                  {wallet.wallet_type || 'MetaMask'}
                                </span>
                                <span className="text-[10px] text-slate-500 flex items-center gap-1">
                                  <Clock size={10} />
                                  Connected: {new Date(wallet.verified_at).toLocaleDateString()}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleCopyWallet(wallet.wallet_address)}
                              className="p-2 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-white transition-colors"
                              title="Copy address"
                            >
                              {copiedWallet === wallet.wallet_address ? (
                                <CheckCheck size={16} className="text-emerald-400" />
                              ) : (
                                <Copy size={16} />
                              )}
                            </button>
                            <button
                              onClick={() => handleDisconnectWallet(wallet)}
                              disabled={disconnectingId === wallet.id}
                              className="p-2 hover:bg-red-500/10 rounded-lg text-red-400 hover:text-red-300 transition-colors disabled:opacity-50"
                              title="Disconnect wallet"
                            >
                              {disconnectingId === wallet.id ? (
                                <Loader2 size={16} className="animate-spin" />
                              ) : (
                                <Trash2 size={16} />
                              )}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </motion.div>
            )}

            {activeTab === 'security' && (
              <motion.div
                key="security"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <Card>
                  <div className="mb-6">
                    <h3 className="text-lg font-medium text-white">Change Password</h3>
                    <p className="text-sm text-slate-500">Update your account password.</p>
                  </div>

                  <div className="space-y-4">
                    <div className="relative">
                      <Input
                        label="Current Password"
                        type={showCurrentPassword ? 'text' : 'password'}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter current password"
                        icon={<Key size={16} />}
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        className="absolute right-3 top-9 text-slate-500 hover:text-white transition-colors"
                      >
                        {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>

                    <div className="relative">
                      <Input
                        label="New Password"
                        type={showNewPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter new password (min 6 characters)"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-9 text-slate-500 hover:text-white transition-colors"
                      >
                        {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>

                    <Input
                      label="Confirm New Password"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                    />

                    {passwordError && (
                      <div className="text-red-400 text-sm flex items-center gap-2 p-2 bg-red-500/10 rounded-lg">
                        <AlertCircle size={14} /> {passwordError}
                      </div>
                    )}

                    {passwordSuccess && (
                      <div className="text-emerald-400 text-sm flex items-center gap-2 p-2 bg-emerald-500/10 rounded-lg">
                        <CheckCheck size={14} /> {passwordSuccess}
                      </div>
                    )}

                    <div className="pt-4">
                      <Button onClick={handleUpdatePassword} disabled={updatingPassword}>
                        {updatingPassword ? <Loader2 size={16} className="animate-spin mr-2" /> : <Shield size={16} className="mr-2" />}
                        Update Password
                      </Button>
                    </div>
                  </div>
                </Card>

                <Card>
                  <div className="mb-4">
                    <h3 className="text-lg font-medium text-white">Session Management</h3>
                    <p className="text-sm text-slate-500">Manage your active session.</p>
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-xl bg-slate-900/30 border border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <div>
                        <p className="text-sm text-white">Current Session</p>
                        <p className="text-xs text-slate-500">Active now</p>
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={signOut} 
                      className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                    >
                      <LogOut size={14} className="mr-1" /> Sign Out
                    </Button>
                  </div>
                  
                  <div className="mt-4 p-3 rounded-lg bg-slate-800/30 border border-slate-700/50">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <ExternalLink size={12} />
                      <span>Session expires when you sign out or after 7 days of inactivity</span>
                    </div>
                  </div>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
// Standalone variants bundle all assets. Debug builds still need Metro.
module.exports = ({ config }) => {
  if (process.env.SL_OFFLINE_BUILD !== '1') return config;
  return {
    ...config,
    android: {
      ...config.android,
      blockedPermissions: [...config.android.blockedPermissions, 'android.permission.INTERNET'],
    },
  };
};

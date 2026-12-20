const { getDefaultConfig } = require('expo/metro-config')
const path = require('path')

const config = getDefaultConfig(__dirname)
// The standalone mobile project imports the shared matching code.
config.watchFolders = [...(config.watchFolders || []), path.resolve(__dirname, '../../lib')]
module.exports = config

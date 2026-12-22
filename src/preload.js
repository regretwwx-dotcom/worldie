'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('whocare', {
  getState: () => ipcRenderer.invoke('state:get'),
  updateState: (patch) => ipcRenderer.invoke('state:update', patch),
  loadPlaylist: (ref) => ipcRenderer.invoke('playlist:load', ref),
  refreshPlaylist: (ref) => ipcRenderer.invoke('playlist:refresh', ref),
  fetchPlaylistUrl: (url) => ipcRenderer.invoke('playlist:fetchUrl', { url }),
  deletePlaylistCache: (ref) => ipcRenderer.invoke('playlist:deleteCache', ref),
  pickPlaylistFile: () => ipcRenderer.invoke('dialog:pickPlaylistFile'),
  pickVideoFile: () => ipcRenderer.invoke('dialog:pickVideoFile'),
  translate: (text) => ipcRenderer.invoke('ai:translate', { text }),
  transcribe: (wav) => ipcRenderer.invoke('ai:transcribe', wav),
  testTranslation: (draft) => ipcRenderer.invoke('ai:test', { draft }),
  testAsr: (draft) => ipcRenderer.invoke('ai:testAsr', { draft }),
  openExternal: (url) => ipcRenderer.invoke('app:openExternal', { url }),
  openDataDir: () => ipcRenderer.invoke('app:openDataDir'),
  clearCache: () => ipcRenderer.invoke('app:clearCache'),
  getInfo: () => ipcRenderer.invoke('app:info'),
});
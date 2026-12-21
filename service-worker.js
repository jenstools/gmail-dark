// The toolbar icon and the keyboard shortcut both land here. The setting lives
// in storage; every open Gmail tab watches it and follows.
async function showState(on) {
  await chrome.action.setBadgeText({ text: on ? '' : 'OFF' });
  await chrome.action.setBadgeBackgroundColor({ color: '#5f6368' });
}

chrome.action.onClicked.addListener(async () => {
  try {
    const { on = true } = await chrome.storage.local.get('on');
    await chrome.storage.local.set({ on: !on });
    await showState(!on);
  } catch (err) {
    console.error('Gmail Dark: could not switch', err);
  }
});

async function restore() {
  const { on = true } = await chrome.storage.local.get('on');
  await showState(on);
}
chrome.runtime.onStartup.addListener(restore);
chrome.runtime.onInstalled.addListener(restore);

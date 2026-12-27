// Service worker : un clic sur l'icône de l'extension ouvre le panneau latéral.
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((err) => console.error('sidePanel.setPanelBehavior', err));

// Service worker : un clic sur l'icône ouvre le panneau latéral, et la règle d'en-têtes
// NBA est (re)posée à chaque démarrage, limitée aux requêtes de l'extension.
import { headerRules, HEADER_RULE_IDS } from './src/logic/rules.js';

chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((err) => console.error('sidePanel.setPanelBehavior', err));

chrome.declarativeNetRequest
  .updateDynamicRules({ removeRuleIds: HEADER_RULE_IDS, addRules: headerRules(chrome.runtime.id) })
  .catch((err) => console.error('declarativeNetRequest.updateDynamicRules', err));

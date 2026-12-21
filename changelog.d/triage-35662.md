### Fixed

- Browser: a page that a site's service worker shows from its saved copy, for example when the site is offline, now loads fully after an agent ran a script on the site. Before, OpenBot deleted the saved copy while the page loaded, so the page stopped halfway and the agent got "Navigation failed (-3)". OpenBot now deletes it after the page loads.

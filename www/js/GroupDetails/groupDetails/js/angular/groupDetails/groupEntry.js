import angular from 'angular';
import { importFilesUnderPath, templateCacheGenerator } from 'roblox-es6-migration-helper';

import '../../../css/groupDetails.scss';
import '../../../css/groupCoverPhoto.scss';

// import main module definition.
import groupModule from './groupModule';
import { normalizeGroupWebViewAppHash } from '../../../ts/react/shared/utils/groupWebViewAppParam';

importFilesUnderPath(require.context('./components/', true, /\.js$/));
importFilesUnderPath(require.context('./constants/', true, /\.js$/));
importFilesUnderPath(require.context('./controllers/', true, /\.js$/));
importFilesUnderPath(require.context('./directives/', true, /\.js$/));
importFilesUnderPath(require.context('./filters/', true, /\.js$/));
importFilesUnderPath(require.context('./services/', true, /\.js$/));

const templateContext = require.context('./', true, /\.html$/);

const templates = templateCacheGenerator(angular, 'groupDetailsHtmlTemplateApp', templateContext);

// Normalize before DOM ready because pages with `ng-modules="group"` are bootstrapped by the
// website's angular.ng-modules script, not by the manual fallback below.
const originalHash = window.location.hash;
const normalizedHash = normalizeGroupWebViewAppHash(originalHash);

if (normalizedHash !== originalHash) {
  window.history.replaceState(
    window.history.state,
    '',
    `${window.location.pathname}${window.location.search}${normalizedHash}`
  );
}

// self manual initialization
angular.element(function () {
  angular.bootstrap('#group-container:not([ng-modules])', [groupModule.name, templates.name]);
});

export default groupModule;

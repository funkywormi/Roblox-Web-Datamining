import groupModule from '../groupModule';

function groupBase($rootScope, groupResources) {
    "ngInject";

    return {
        restrict: "A",
        templateUrl: groupResources.templates.groupBaseTemplate,
        link: function (scope, elements, params) {
            $rootScope.captcha = {
                activated: false
            };
        }
    }
};

groupModule.directive("groupBase", groupBase);

export default groupBase;
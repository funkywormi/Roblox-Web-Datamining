import type React from "react";
import { BrowserRouter } from "react-router-dom";
import { TranslationProvider } from "@rbx/core-scripts/react";
import { SubscriptionsContainer } from "@rbx/subscriptions/ts/react/gameSubscriptions/containers/SubscriptionsContainer";
import GameSubscriptionsProvider from "@rbx/subscriptions/ts/react/gameSubscriptions/providers/GameSubscriptionsProvider";
import { experienceSubscriptionTranslationConfig } from "@rbx/subscriptions/ts/react/gameSubscriptions/translation.config";
import SingleButtonModalProvider from "@rbx/subscriptions/ts/react/shared/providers/SingleButtonModalProvider";
import SystemFeedbackProvider from "@rbx/subscriptions/ts/react/shared/providers/SystemFeedbackProvider";
import { subscriptionContainerId } from "@rbx/subscriptions/ts/core/constants/browserConstants";
import "@rbx/subscriptions/css/gameSubscriptions/gameSubscriptions.scss";
import "@rbx/subscriptions/css/tailwind.css";

/**
 * The experience's subscriptions, mounted the same way the gameSubscriptions bundle mounts them,
 * under the entry's shared QueryClientProvider.
 * The subscriptions styles are scoped to #rbx-subscriptions-container, so it keeps that id.
 */
const GameSubscriptions = (): React.JSX.Element => (
  <div id={subscriptionContainerId}>
    <SystemFeedbackProvider>
      <TranslationProvider config={experienceSubscriptionTranslationConfig}>
        <GameSubscriptionsProvider>
          <SingleButtonModalProvider>
            <BrowserRouter>
              <SubscriptionsContainer />
            </BrowserRouter>
          </SingleButtonModalProvider>
        </GameSubscriptionsProvider>
      </TranslationProvider>
    </SystemFeedbackProvider>
  </div>
);

export default GameSubscriptions;

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon, VisuallyHidden } from "@rbx/foundation-ui";
import SupportChatSession from "./SupportChatSession";
import SupportChatComposer, { SupportChatComposerControls } from "./SupportChatComposer";
import { SupportChatThinking, SupportChatUserText } from "./SupportChatText";
import { COMMON_ISSUES } from "./supportChatLandingContent";
import "./SupportChatLanding.scss";

const HEADING = "Roblox Support is ready to help";
const COMMON_ISSUES_LABEL = "Common issues";
/** The conversation endpoint refuses a longer first message. */
const MESSAGE_MAX_LENGTH = 1000;
/**
 * How long a chosen issue sits in the box before it is sent, so the visitor sees what is going
 * out and can stop it. With reduced motion the issues don't fade, so the wait is shorter.
 */
const ISSUE_SEND_DELAY_MS = 600;
const ISSUE_SEND_DELAY_REDUCED_MOTION_MS = 250;
const ISSUE_EDIT_KEPT = "Canceled. Your edit is kept. Send when you’re ready.";
const ISSUE_CANCELED = "Canceled.";
const ISSUE_CANCELED_TEXT_BACK = "Canceled. Your earlier text is back.";

const issueSendDelay = () => {
  // The DOM lib types matchMedia as always present. The test environment does not have it.
  const media = globalThis as { matchMedia?: (query: string) => MediaQueryList };
  return media.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ? ISSUE_SEND_DELAY_REDUCED_MOTION_MS
    : ISSUE_SEND_DELAY_MS;
};

type SupportChatLandingProps = {
  /**
   * Starts the conversation with the visitor's first message. A rejection, such as a closed
   * captcha, returns to the landing with the message back in the box. Until a sender is passed,
   * nothing can be sent.
   */
  onSend?: (message: string) => void | Promise<void>;
  /** Follows the message box, so text typed while the first message sends can move to the chat. */
  onDraftChange?: (draft: string) => void;
  /** The title of the Help Center article the visitor came from, once it is known. */
  articlePrefill?: string;
  /** The visitor edited or cleared that title, so a remount must not fill it again. */
  onPrefillDismiss?: () => void;
  /** Leaves the common issues out, for a visitor who arrived with an issue already in mind. */
  hideCommonIssues?: boolean;
};

/**
 * The new support landing, following the v17 mock: one message box, with the common issues below
 * it. A typed message starts the conversation, which shows in the chat frame while it is created.
 * A chosen issue is written into the box first, and sent after a short pause.
 */
const SupportChatLanding = ({
  onSend,
  onDraftChange,
  articlePrefill,
  onPrefillDismiss,
  hideCommonIssues = false,
}: SupportChatLandingProps): React.ReactElement => {
  // `carried` is the text a chosen issue replaced in the box, which moves to the chat's box.
  const [pending, setPending] = useState<{ text: string; carried: string }>();
  // The issue written into the box and about to be sent, with the text it replaced there.
  const [chosen, setChosen] = useState<{ text: string; replaced: string }>();
  // The same choice, readable at once. Clearing the state alone does not stop the timer in time:
  // its cleanup runs in a later task than the render, so a timer that is already due still fires.
  const waiting = useRef<typeof chosen>();
  const setChoice = (choice: typeof chosen) => {
    waiting.current = choice;
    setChosen(choice);
  };
  // Text a chosen issue replaced and an edit then left out of the box. It moves to the chat's
  // box with the next message, like the text a sent issue replaced.
  const setAside = useRef("");
  const [issueStatus, setIssueStatus] = useState("");
  const composer = useRef<SupportChatComposerControls>(null);
  const [homeDraft, setHomeDraft] = useState("");
  // The home composer unmounts while a message is sending, so this has to outlive it. Once the
  // visitor changes the prefilled title, a new composer must not put that title back.
  const [prefillDismissed, setPrefillDismissed] = useState(false);
  const sawPrefill = useRef(false);
  // What is in the home box, and what is in the chat frame's box while the first message sends.
  const homeBox = useRef("");
  const followUp = useRef("");
  const isMounted = useRef(true);
  const canSend = onSend !== undefined && pending === undefined;

  // A layout effect, so that leaving the page stops a waiting issue before its timer can fire.
  useLayoutEffect(
    () => () => {
      isMounted.current = false;
      waiting.current = undefined;
    },
    [],
  );

  const noteHomeDraft = (draft: string) => {
    homeBox.current = draft;
    // A chosen issue in the box is not the visitor's own text.
    if (prefillDismissed || chosen !== undefined) {
      return;
    }
    if (articlePrefill && draft === articlePrefill) {
      sawPrefill.current = true;
      return;
    }
    // "" is the box before the title is written in. The visitor's own text, or clearing the title
    // after it was shown, means a later remount must not fill the title again.
    const visitorTypedTheirOwn = draft !== "" && draft !== articlePrefill;
    const visitorClearedTheTitle = sawPrefill.current && draft !== articlePrefill;
    if (visitorTypedTheirOwn || visitorClearedTheTitle) {
      setPrefillDismissed(true);
      onPrefillDismiss?.();
    }
  };

  /** `replaced` is the text a chosen issue took the place of; a typed message leaves it out. */
  const send = async (text: string, replaced?: string) => {
    if (!canSend) {
      // Nothing can be sent, so a chosen issue stays in the box as plain text.
      setChoice(undefined);
      setIssueStatus("");
      return;
    }
    const wasTyped = replaced === undefined;
    // A typed message was just cleared from the box by sending it.
    const carried = [replaced, setAside.current].filter(Boolean).join("\n");
    setAside.current = "";
    followUp.current = carried;
    setPending({ text, carried });
    setChoice(undefined);
    setIssueStatus("");
    try {
      await onSend(text);
    } catch {
      if (isMounted.current) {
        // A chosen issue was never the visitor's own text, so only a typed message goes back in
        // the box.
        setHomeDraft([wasTyped ? text : "", followUp.current].filter(Boolean).join("\n"));
        setPending(undefined);
      }
    }
  };

  const chooseIssue = (text: string) => {
    if (!canSend || chosen !== undefined) {
      return;
    }
    const replaced = homeBox.current;
    setChoice({ text, replaced });
    setIssueStatus(`${text} filled in. Sending now. Press Escape to cancel.`);
    composer.current?.replaceDraft(text);
  };

  const keepIssueEdit = () => {
    if (waiting.current === undefined) {
      return;
    }
    // The edit stays in the box, so Escape can no longer put the replaced text back there.
    setAside.current = [waiting.current.replaced, setAside.current].filter(Boolean).join("\n");
    setChoice(undefined);
    setIssueStatus(ISSUE_EDIT_KEPT);
  };

  // The timer below fires in a later render than the one that set it, so it reaches the current
  // `send` through this. A layout effect keeps it current as soon as a render commits.
  const latestSend = useRef(send);
  useLayoutEffect(() => {
    latestSend.current = send;
  });

  // While a chosen issue waits in the box, it is sent after the pause, and Escape takes it back
  // out wherever the focus is. Sending, editing, cancelling and leaving the page all clear the
  // choice. The timer and the listener can outlive that by a moment, so both check `waiting`.
  useEffect(() => {
    if (chosen === undefined) {
      return undefined;
    }
    const timer = setTimeout(() => {
      if (waiting.current !== chosen) {
        return;
      }
      // `send` handles a failed send itself, so there is nothing to wait for here.
      // eslint-disable-next-line no-void, @rbx/promises/prefer-query-mutation
      void latestSend.current(chosen.text, chosen.replaced);
    }, issueSendDelay());
    const cancelOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || waiting.current !== chosen) {
        return;
      }
      event.preventDefault();
      composer.current?.replaceDraft(chosen.replaced);
      setChoice(undefined);
      setIssueStatus(chosen.replaced.trim() ? ISSUE_CANCELED_TEXT_BACK : ISSUE_CANCELED);
    };
    window.addEventListener("keydown", cancelOnEscape);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", cancelOnEscape);
    };
  }, [chosen]);

  if (pending !== undefined) {
    return (
      <SupportChatSession
        data-testid="support-chat-landing"
        dock={
          <SupportChatComposer
            onSubmit={() => undefined}
            isDisabled
            maxLength={MESSAGE_MAX_LENGTH}
            focusOnMount
            initialDraft={pending.carried}
            onDraftChange={draft => {
              followUp.current = draft;
              onDraftChange?.(draft);
            }}
          />
        }
      >
        <SupportChatUserText>{pending.text}</SupportChatUserText>
        <SupportChatThinking />
      </SupportChatSession>
    );
  }

  return (
    <div className="support-chat-landing-home" data-testid="support-chat-landing">
      <div className="support-chat-landing-intro">
        <Icon
          name="icon-regular-headphones"
          size="XXLarge"
          className="support-chat-landing-mark"
          aria-hidden
        />
        <h1 id="support-chat-heading" className="text-heading-medium content-emphasis">
          {HEADING}
        </h1>
      </div>

      <SupportChatComposer
        variant="landing"
        // Enter during the pause sends the chosen issue right away.
        onSubmit={message => send(message, message === chosen?.text ? chosen.replaced : undefined)}
        isDisabled={!canSend}
        maxLength={MESSAGE_MAX_LENGTH}
        focusOnMount
        initialDraft={homeDraft}
        prefill={prefillDismissed ? undefined : articlePrefill}
        onDraftChange={noteHomeDraft}
        onEdit={chosen === undefined ? undefined : keepIssueEdit}
        controlsRef={composer}
      />

      {!hideCommonIssues && (
        <ul
          className={`support-chat-landing-issues${chosen === undefined ? "" : " is-fading"}`}
          aria-label={COMMON_ISSUES_LABEL}
        >
          {COMMON_ISSUES.map(issue => (
            <li key={issue.text}>
              <button
                type="button"
                className="support-chat-landing-issue text-label-medium"
                disabled={!canSend || chosen !== undefined}
                onClick={() => {
                  chooseIssue(issue.text);
                }}
              >
                <span className="support-chat-landing-issue-text">{issue.text}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <VisuallyHidden>
        <span role="status" aria-live="polite">
          {issueStatus}
        </span>
      </VisuallyHidden>
    </div>
  );
};

export default SupportChatLanding;

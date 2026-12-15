import { useCallback, useEffect, useRef, useState } from "react";
import { uuidService } from "@rbx/core-scripts/legacy/core-utilities";
import { useTranslation } from "@rbx/core-scripts/legacy/react-utilities";
import {
  C3ChatMessage,
  C3ChatMessageType,
  C3ChatMetadataPayload,
  C3ContentResponse,
  C3EndReason,
  C3Interaction,
} from "../core/types/c3Chat";
import { useGetChatMessage, usePostChatMessage } from "./c3ChatServices";

// timeout after which we consider the chatbot response as timed out
const TIMEOUT_DURATION = 10 * 60_000;

// custom hook to handle the chat timeout
const useChatTimeout = (onTimeout: () => void) => {
  const timeoutIdRef = useRef<number | undefined>(undefined);

  // we assume we'll always want to call the latest `onTimeout` function given
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;

  // keep resetChatTimeout identity
  const resetChatTimeout = useCallback(() => {
    clearTimeout(timeoutIdRef.current);
    timeoutIdRef.current = setTimeout(() =>
      // get a reference at the point we make the timeout call
      {
        onTimeoutRef.current();
      }, TIMEOUT_DURATION) as unknown as number;
  }, []);

  // at the beginning, we're waiting for a response
  // so we need to start a timer
  useEffect(() => {
    resetChatTimeout();
    return () => {
      clearTimeout(timeoutIdRef.current);
    };
  }, [resetChatTimeout]);

  return {
    resetChatTimeout,
    clearChatTimeout: () => {
      clearTimeout(timeoutIdRef.current);
    },
  };
};

const useChat = (
  chatConfig: C3ChatMetadataPayload,
): {
  messages: C3ChatMessage[];
  /** `response` answers a control on the latest bot message; `message` is its label. */
  handleSendMessage: (message: string, response?: C3ContentResponse) => void;
  isChatEnded: boolean;
  endReason?: C3EndReason;
  waitingForResponse: boolean;
} => {
  const [messages, setMessages] = useState(() => {
    const firstMessage: C3ChatMessage = {
      ...chatConfig.firstUserInteraction,
      id: uuidService.generateRandomUuid(),
      isUser: true,
    };
    return [firstMessage];
  });
  // we are waiting for a response from the chatbot at the begginning
  const [waitingForResponse, setWaitingForResponse] = useState(true);
  const [lastMessageOrdinal, setLastMessageOrdinal] = useState(0);
  const [isChatEnded, setChatEnded] = useState(false);
  // A turn runs from a send (or the first message) until a reply arrives. Failure counts belong
  // to the turn that is still open: a POST count lingers until the next send, and polling goes on
  // after a reply, so neither may add an error once the turn has been answered. The ref lets the
  // error effect see an answer that arrived in the same commit.
  const [isTurnAnswered, setTurnAnsweredState] = useState(false);
  const isTurnAnsweredRef = useRef(false);
  const setTurnAnswered = (answered: boolean) => {
    isTurnAnsweredRef.current = answered;
    setTurnAnsweredState(answered);
  };
  const [endReason, setEndReason] = useState<C3EndReason>();
  const { resetChatTimeout, clearChatTimeout } = useChatTimeout(() => {
    setWaitingForResponse(false);
  });
  const { translate } = useTranslation();

  const { data: c3GetMessageResponse, failureCount: failureCountGetMessage } = useGetChatMessage(
    chatConfig.conversationId,
    chatConfig.conversationAuthToken,
    lastMessageOrdinal,
    waitingForResponse,
    !isChatEnded,
  );
  const { postChatMessage, failureCount: failureCountPostMessage } = usePostChatMessage(
    chatConfig.conversationId,
    chatConfig.conversationAuthToken,
  );

  // we want to trigger the useEffect only when we get new messages
  const lastMessageId = c3GetMessageResponse?.length
    ? c3GetMessageResponse[c3GetMessageResponse.length - 1]!.id
    : "";

  useEffect(
    () => {
      // we just received new messages
      if (c3GetMessageResponse?.length) {
        clearChatTimeout();
        const newMessages = c3GetMessageResponse
          .filter(message => message.type !== C3ChatMessageType.EndConversation)
          .map(
            message =>
              ({
                ...message,
                Id: message.id,
                Message: message.message,
                Type: message.type,
                Ordinal: message.ordinal,
                isUser: false,
              }) as C3ChatMessage,
          );
        // A poll failure is only a stand-in. The stored reply replaces it.
        setMessages(prevMessages => [
          ...prevMessages.filter(message => !message.isClientError),
          ...newMessages,
        ]);
        setTurnAnswered(true);
        setWaitingForResponse(false);
        setLastMessageOrdinal(c3GetMessageResponse[c3GetMessageResponse.length - 1]!.ordinal);
        // conversation ended
        const endMessage = c3GetMessageResponse.find(
          message => message.type === C3ChatMessageType.EndConversation,
        );
        if (endMessage) {
          setChatEnded(true);
          setEndReason(endMessage.endReason);
        }
      }

      return () => {
        clearChatTimeout();
      };
      // this useEffect should run when we receive new messages
    },
    // TODO: fix me
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lastMessageId],
  );

  const handleSendMessage = (message: string, ordinal: number, response?: C3ContentResponse) => {
    const newC3Interaction: C3Interaction = {
      message,
      ordinal,
      id: uuidService.generateRandomUuid(),
      type: C3ChatMessageType.Message,
      ...(response && { response }),
    };
    const newMessage: C3ChatMessage = {
      ...newC3Interaction,
      isUser: true,
    };
    postChatMessage(newC3Interaction);
    // A new send opens a new turn, so the previous failure no longer applies.
    setMessages(prevMessages => [
      ...prevMessages.filter(prevMessage => !prevMessage.isClientError),
      newMessage,
    ]);
    setTurnAnswered(false);
    setWaitingForResponse(true);
    resetChatTimeout();
  };

  // We keep retrying while a reply is pending, so a failure only shows once waiting has ended,
  // and only for a turn that no reply has answered. React Query resets a query's failure count to 0 at the start of every refetch, so during an
  // outage the count cycles 0 -> 1 -> 0 and this flag goes false -> true on each poll. The
  // line below is therefore kept until a reply arrives or the user sends, not tied to the flag.
  const showErrorMessage =
    (failureCountGetMessage > 0 || failureCountPostMessage > 0) &&
    !waitingForResponse &&
    !isTurnAnswered;

  useEffect(
    () => {
      if (!showErrorMessage || isTurnAnsweredRef.current) {
        return;
      }

      setMessages(prevMessages => {
        if (prevMessages.some(message => message.isClientError)) {
          return prevMessages;
        }
        return [
          ...prevMessages,
          {
            id: uuidService.generateRandomUuid(),
            message: translate("Chat.Description.ErrorMessage"),
            type: C3ChatMessageType.Message,
            ordinal: lastMessageOrdinal + 1,
            isUser: false,
            isClientError: true,
          },
        ];
      });
    },
    // Later failed polls find the line already there and leave it alone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [showErrorMessage],
  );

  return {
    messages,
    handleSendMessage: (message, response) => {
      handleSendMessage(message, lastMessageOrdinal, response);
    },
    isChatEnded,
    endReason,
    waitingForResponse,
  };
};

export default useChat;

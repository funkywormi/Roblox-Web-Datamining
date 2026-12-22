import { useTranslation } from "react-utilities";
import { TAccessRequest } from "../../../../types/privacyTypes";
import privacyTranslationConstants, {
  getOptionalDataGroup,
} from "../../constants/contentConstants/privacyTranslationConstants";

// Requests whose report is done. Every other state, including ones added later, is in progress.
const completedStates = new Set(["COMPLETE", "EXPIRED"]);

const isCompletedAccessRequest = (request: TAccessRequest): boolean =>
  completedStates.has(request.state);

type DataRequestHistoryListProps = {
  accessRequests: TAccessRequest[];
  // False when only part of the history could be read: the "last 6 months" note would overstate it.
  isWholeHistory?: boolean;
};

function DataRequestHistoryList({
  accessRequests,
  isWholeHistory = true,
}: DataRequestHistoryListProps): JSX.Element {
  const { translate, intl } = useTranslation();
  const formatDate = (date: string) =>
    intl.getDateTimeFormatter().getCustomDateTime(date, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  // Comma-separated in the user's locale, with no "and", to read as a list of names. Browsers
  // without Intl.ListFormat (e.g. Safari before 14.1) get the names joined with commas.
  const groupListFormat =
    typeof globalThis.Intl.ListFormat === "function"
      ? new globalThis.Intl.ListFormat(intl.getLocale(), { type: "unit", style: "short" })
      : { format: (names: string[]) => names.join(", ") };

  // Every request includes the standard packet; groups with no text are not shown.
  const groupNames = (request: TAccessRequest) =>
    groupListFormat.format([
      translate(privacyTranslationConstants.standardDataGroup.label),
      ...request.bundles.flatMap(id => {
        const keys = getOptionalDataGroup(id);
        return keys ? [translate(keys.label)] : [];
      }),
    ]);

  const status = (request: TAccessRequest) => {
    if (!isCompletedAccessRequest(request)) {
      return (
        <span className="text-body-small content-default">
          {translate(privacyTranslationConstants.dataRequestGeneratingLabel)}
        </span>
      );
    }
    if (!request.expires_at) {
      return null;
    }
    const isExpired = request.state === "EXPIRED";
    return (
      <span className={`text-body-small ${isExpired ? "content-system-alert" : "content-default"}`}>
        {translate(
          isExpired
            ? privacyTranslationConstants.dataRequestExpiredLabel
            : privacyTranslationConstants.dataRequestExpiresLabel,
          { date: formatDate(request.expires_at) },
        )}
      </span>
    );
  };

  // One bordered list per section, one row per request, divided like the package's other lists.
  const listClassName =
    "stroke-standard stroke-default radius-large clip list-none padding-none margin-none [&>li+li]:[border-top:var(--stroke-standard)_solid_var(--color-stroke-default)]";

  const section = (id: string, headingKey: string, requests: TAccessRequest[]) =>
    requests.length > 0 && (
      <section aria-labelledby={id} className="flex flex-col gap-small">
        <h4 id={id} className="text-title-medium content-emphasis margin-none">
          {translate(headingKey)}
        </h4>
        <ul className={listClassName}>
          {requests.map(request => (
            <li key={request.id} className="padding-large flex flex-col gap-xsmall">
              <span className="text-title-small content-emphasis">
                {translate(privacyTranslationConstants.dataRequestSubmittedLabel, {
                  date: formatDate(request.create_time),
                })}
              </span>
              {status(request)}
              <span className="text-body-small content-muted">{groupNames(request)}</span>
            </li>
          ))}
        </ul>
      </section>
    );

  if (accessRequests.length === 0) {
    return (
      <p className="text-body-medium content-default margin-none">
        {translate(privacyTranslationConstants.noDataRequestsDescription)}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-large">
      {section(
        "data-requests-in-progress",
        privacyTranslationConstants.dataRequestsInProgressLabel,
        accessRequests.filter(request => !isCompletedAccessRequest(request)),
      )}
      {section(
        "data-requests-completed",
        privacyTranslationConstants.dataRequestsCompletedLabel,
        accessRequests.filter(isCompletedAccessRequest),
      )}
      {isWholeHistory && (
        <span className="text-body-small content-muted">
          {translate(privacyTranslationConstants.dataRequestHistoryPeriodDescription)}
        </span>
      )}
    </div>
  );
}

export default DataRequestHistoryList;

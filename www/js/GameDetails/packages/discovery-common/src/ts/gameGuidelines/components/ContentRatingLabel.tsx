import React from "react";
import IarcRatingIcon from "../../common/components/IarcRatingIcon";

export type ContentRatingLabelProps = {
  title?: string;
  description?: string;
  iconContentId?: string;
  iconAlt?: string;
  iconAspectRatio?: number;
};

const ContentRatingLabel = ({
  title,
  description,
  iconContentId,
  iconAlt,
  iconAspectRatio,
}: ContentRatingLabelProps): React.JSX.Element => (
  <div
    className="content-rating-label radius-medium padding-medium stroke-standard stroke-default content-emphasis"
    data-testid="content-rating-label"
  >
    <div className="content-rating-label-content">
      <IarcRatingIcon
        contentId={iconContentId}
        displayText={iconAlt ?? title}
        aspectRatio={iconAspectRatio}
        className="content-rating-label-icon"
      />
      <div className="content-rating-label-text">
        {title && <p className="content-rating-label-title text-title-small">{title}</p>}
        {description && (
          <p className="content-rating-label-description text-body-small">{description}</p>
        )}
      </div>
    </div>
  </div>
);

export default ContentRatingLabel;

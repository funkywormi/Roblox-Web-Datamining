import classNames from 'classnames';
import React, { FunctionComponent } from 'react';
import { Link } from '@rbx/core-ui/legacy/react-style-guide';
import { Thumbnail2d, ThumbnailTypes, DefaultThumbnailSize } from '@rbx/thumbnails';
import { AgentType, urlService } from '../ts';
import type { Agent } from '../ts';

interface MemberComponentProps {
  member?: Agent | null;
}

const MemberComponent: FunctionComponent<MemberComponentProps> = ({ member = null }) => {
  if (!member) {
    return null;
  }

  const agentProfileUrl = urlService.getAgentProfileUrl(member) ?? undefined;

  return (
    <div className='avatar-card'>
      <div
        className={classNames('avatar', 'avatar-headshot-xs', {
          'avatar-headshot': member.type === AgentType.User,
          'group-icon': member.type === AgentType.Group
        })}>
        <a className='avatar-card-link' href={agentProfileUrl}>
          <Thumbnail2d
            containerClass={classNames({ 'avatar-card-image': member.type === AgentType.User })}
            type={
              member.type === AgentType.Group
                ? ThumbnailTypes.groupIcon
                : ThumbnailTypes.avatarHeadshot
            }
            targetId={member.id}
            size={DefaultThumbnailSize}
          />
        </a>
      </div>
      <div className='avatar-card-caption'>
        <Link url={agentProfileUrl} className='avatar-card-name text-name text-overflow'>
          {member.name}
        </Link>
      </div>
    </div>
  );
};

export default MemberComponent;

import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';
import type { ActivityLogDto } from '../types';
import { describeActivity } from './activityText';
import { formatDateTime } from './formatDate';
import { UserAvatar } from './UserAvatar';

interface Props {
  activities: ActivityLogDto[];
  label: string;
}

/** 活動紀錄清單（B9），順序依後端回傳（新到舊）。 */
export function ActivityList({ activities, label }: Props) {
  return (
    <List aria-label={label} disablePadding>
      {activities.map((activity, index) => (
        <ListItem
          key={activity.id}
          divider={index < activities.length - 1}
          disableGutters
          sx={{ alignItems: 'flex-start', gap: 1.5 }}
        >
          <UserAvatar name={activity.actorName} />
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ overflowWrap: 'anywhere' }}>{describeActivity(activity)}</Typography>
            <Typography variant="body2" color="text.secondary">
              {formatDateTime(activity.createdAt)}
            </Typography>
          </Box>
        </ListItem>
      ))}
    </List>
  );
}

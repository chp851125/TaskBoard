import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';
import type { ActivityLogDto } from '../types';
import { formatDateTime } from './formatDate';

interface Props {
  activities: ActivityLogDto[];
  label: string;
}

/** 後端寫入的描述以操作者名稱開頭，種子資料的沒有，在此補上。 */
function withActor({ actorName, description }: ActivityLogDto): string {
  return description.startsWith(`${actorName} `) ? description : `${actorName} ${description}`;
}

/** 活動紀錄清單（B9），順序依後端回傳（新到舊）。 */
export function ActivityList({ activities, label }: Props) {
  return (
    <List aria-label={label}>
      {activities.map((activity) => (
        <ListItem key={activity.id} divider disableGutters sx={{ display: 'block' }}>
          <Typography sx={{ overflowWrap: 'anywhere' }}>{withActor(activity)}</Typography>
          <Typography variant="body2" color="text.secondary">
            {formatDateTime(activity.createdAt)}
          </Typography>
        </ListItem>
      ))}
    </List>
  );
}

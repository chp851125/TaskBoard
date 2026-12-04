import Avatar from '@mui/material/Avatar';
import type { ComponentProps } from 'react';

const COLORS = ['#3949ab', '#00796b', '#8e24aa', '#c2410c', '#0277bd', '#6d4c41', '#ad1457', '#2e7d32'];

/** 顏色由名稱決定，同一人在各畫面一致。 */
function colorOf(name: string): string {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  return COLORS[hash % COLORS.length];
}

type Props = Omit<ComponentProps<typeof Avatar>, 'children'> & {
  /** null 表示未指派。 */
  name: string | null;
  size?: number;
};

/** 以名稱末兩字呈現的頭像。其餘屬性傳給 Avatar（供 AvatarGroup 使用）。 */
export function UserAvatar({ name, size = 28, sx, ...rest }: Props) {
  return (
    <Avatar
      {...rest}
      title={name ?? '未指派'}
      aria-hidden
      sx={[
        {
          width: size,
          height: size,
          fontSize: size * 0.4,
          bgcolor: name ? colorOf(name) : 'grey.400',
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {name ? [...name].slice(-2).join('') : '？'}
    </Avatar>
  );
}

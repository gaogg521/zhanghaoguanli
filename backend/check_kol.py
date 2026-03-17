import sqlite3
conn = sqlite3.connect('app.db')
conn.row_factory = sqlite3.Row
cur = conn.cursor()
cur.execute("SELECT id FROM platforms WHERE key = 'youtube'")
row = cur.fetchone()
if not row:
    print('未找到 YouTube 平台')
else:
    pid = row['id']
    cur.execute('SELECT COUNT(*) FROM accounts WHERE platform_id = ?', (pid,))
    total = cur.fetchone()[0]
    cur.execute('''
        SELECT id, handle, display_name, follower_count, works_count, views,
               length(notes) as notes_len, length(avatar_url) as has_avatar
        FROM accounts WHERE platform_id = ? ORDER BY id LIMIT 15
    ''', (pid,))
    rows = cur.fetchall()
    print('YouTube KOL 账号当前数据（共 %d 条）:' % total)
    print('-' * 95)
    for r in rows:
        name = (r['display_name'] or '')[:22]
        print('ID %3d | %-22s | 订阅: %10d | 视频: %6d | 播放: %12d | 有头像: %s' % (
            r['id'], name, r['follower_count'], r['works_count'], r['views'], '是' if r['has_avatar'] else '否'))
conn.close()

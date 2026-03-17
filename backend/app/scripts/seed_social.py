"""填充社媒热点、爆款作品、脚本库表初始数据（与前端原静态数据一致）。"""
import json
import os
import sys

# backend 根目录
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app.core.config import settings
from app.db.session import make_engine, make_session_local, Base
from app.models.social_hotspot import (
    HotspotBgm,
    HotspotContentType,
    HotspotPlatformStat,
    HotspotRankItem,
    HotspotSummary,
    HotspotTopic,
    HotspotTrend,
)
from app.models.social_viral import ScriptCard, ScriptLib, ViralWork


def run():
    engine = make_engine(settings.db_url)
    Base.metadata.create_all(bind=engine)
    Session = make_session_local(engine)
    db = Session()
    try:
        # ----- 社媒热点：平台统计 -----
        if db.query(HotspotPlatformStat).first() is None:
            for i, (key, label, count) in enumerate([
                ("all", "全部平台", 15820),
                ("youtube", "YouTube", 5200),
                ("tiktok", "TikTok", 4800),
                ("facebook", "Facebook", 2100),
                ("instagram", "Instagram", 2320),
                ("twitter", "X (Twitter)", 1400),
            ]):
                db.add(HotspotPlatformStat(key=key, label=label, count=count, sort_order=i))

        # ----- 社媒热点：趋势 -----
        if db.query(HotspotTrend).first() is None:
            for i, (date, works, plays, interact, fans) in enumerate([
                ("1.1", 320, 52000, 8200, 1200),
                ("1.2", 380, 61000, 9500, 1400),
                ("1.3", 410, 72000, 11200, 1800),
                ("1.4", 390, 68000, 10500, 1600),
                ("1.5", 450, 85000, 13200, 2100),
                ("1.6", 500, 92000, 14800, 2400),
            ]):
                db.add(HotspotTrend(date=date, works=works, plays=plays, interact=interact, fans=fans, sort_order=i))

        # ----- 社媒热点：总览卡片 -----
        if db.query(HotspotSummary).first() is None:
            for i, (title, value, change, is_up) in enumerate([
                ("作品总数", "1.23万", "1.23%", True),
                ("互动总量", "8.56万", "2.1%", True),
                ("总播放量", "256万", "-0.5%", False),
                ("总涨粉量", "1.82万", "3.2%", True),
            ]):
                db.add(HotspotSummary(title=title, value=value, change_val=change, is_up=is_up, sort_order=i))

        # ----- 社媒热点：热门话题 -----
        if db.query(HotspotTopic).first() is None:
            for i, (name, value, trend) in enumerate([
                ("#ViralChallenge", 28500, "up"),
                ("#TechReview", 16200, "up"),
                ("#TravelVlog", 13400, "down"),
                ("#DIY", 11800, "up"),
                ("#Unboxing", 9200, "up"),
            ]):
                db.add(HotspotTopic(name=name, value=value, trend=trend, sort_order=i))

        # ----- 社媒热点：热门BGM -----
        if db.query(HotspotBgm).first() is None:
            for i, (name, value, trend) in enumerate([
                ("Viral Sound #1", 5200, "up"),
                ("Trending Audio", 4100, "down"),
                ("Popular Track", 3800, "up"),
            ]):
                db.add(HotspotBgm(name=name, value=value, trend=trend, sort_order=i))

        # ----- 社媒热点：内容类型 -----
        if db.query(HotspotContentType).first() is None:
            for i, (name, value) in enumerate([
                ("Lifestyle", 28),
                ("Entertainment", 22),
                ("Tech", 18),
                ("Fashion", 14),
                ("Tutorial", 18),
            ]):
                db.add(HotspotContentType(name=name, value=value, sort_order=i))

        # ----- 社媒热点：排行榜 -----
        if db.query(HotspotRankItem).first() is None:
            for i, (rank, title, tag, plays, interact, comments, likes, shares, fav) in enumerate([
                (1, "Get ready with me - morning routine", "Lifestyle", "2.5M", "185K", "28K", "156K", "12K", "89K"),
                (2, "iPhone 16 unboxing & first impressions", "Tech", "1.8M", "120K", "18K", "98K", "8.2K", "52K"),
                (3, "Day in my life in NYC", "Vlog", "1.2M", "85K", "12K", "72K", "5.1K", "38K"),
            ]):
                db.add(HotspotRankItem(
                    rank=rank, title=title, tag=tag, plays=plays, interact=interact,
                    comments=comments, likes=likes, shares=shares, fav=fav, sort_order=i
                ))

        # ----- 爆款作品 -----
        if db.query(ViralWork).first() is None:
            for i, (rank, title, author, platform, plays, likes, comments, rate, fans, video_url) in enumerate([
                (1, "Get ready with me - morning routine", "@LifestyleCreator", "TikTok", "2.5M", "185K", "8.2K", "8.2%", "+5.2K", "https://www.youtube.com/embed/jNQXAC9IVRw"),
                (2, "iPhone 16 unboxing & first look", "@TechReview", "YouTube", "1.8M", "120K", "6.1K", "7.8%", "+3.8K", "https://www.youtube.com/embed/jNQXAC9IVRw"),
                (3, "Day in my life in NYC", "@TravelVlog", "YouTube", "1.2M", "95K", "4.5K", "8.8%", "+2.9K", "https://www.youtube.com/embed/jNQXAC9IVRw"),
                (4, "Viral challenge try", "@DailyCreator", "TikTok", "980K", "72K", "3.2K", "7.3%", "+2.1K", ""),
                (5, "OOTD & outfit ideas", "@FashionFeed", "Instagram", "850K", "68K", "2.8K", "8.0%", "+1.8K", ""),
            ]):
                db.add(ViralWork(rank=rank, title=title, author=author, platform=platform, plays=plays, likes=likes, comments=comments, rate=rate, fans=fans, video_url=video_url or "", sort_order=i))

        # ----- 脚本卡片 -----
        if db.query(ScriptCard).first() is None:
            for i, (title, type_, platforms, steps, play_range, rate_range, potential, potential_color) in enumerate([
                ("抽卡欧皇脚本", "反转类", "TikTok, YouTube", ["开场悬念", "过程紧张", "结果惊喜", "互动引导"], "80K-150K", "8-10%", "高", "success"),
                ("Boss挑战脚本", "挑战类", "TikTok, YouTube, Instagram", ["挑战宣言", "技巧展示", "最终击败", "挑战观众"], "50K-120K", "9-12%", "中高", "processing"),
                ("角色测评脚本", "测评类", "YouTube, TikTok", ["惊人数据", "技能展示", "实战验证", "总结建议"], "40K-100K", "7-9%", "中", "warning"),
                ("搞笑演绎脚本", "搞笑类", "TikTok, Instagram", ["日常场景", "游戏元素", "搞笑对比", "结尾彩蛋"], "60K-130K", "10-13%", "高", "success"),
            ]):
                db.add(ScriptCard(
                    title=title, type=type_, platforms=platforms, steps_json=json.dumps(steps, ensure_ascii=False),
                    play_range=play_range, rate_range=rate_range, potential=potential, potential_color=potential_color, sort_order=i
                ))

        # ----- 脚本库 -----
        if db.query(ScriptLib).first() is None:
            for i, (name, type_, platforms, date) in enumerate([
                ("Boss挑战脚本", "挑战类", "TikTok, YouTube", "2026-03-10"),
                ("新手教程脚本", "教学类", "YouTube", "2026-03-08"),
                ("PvP技巧脚本", "攻略类", "TikTok", "2026-03-05"),
            ]):
                db.add(ScriptLib(name=name, type=type_, platforms=platforms, date=date, sort_order=i))

        db.commit()
        print("seed_social: 社媒热点、爆款、脚本库初始数据已写入。")
    finally:
        db.close()


if __name__ == "__main__":
    run()

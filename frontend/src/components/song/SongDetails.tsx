import type { SongCandidate } from "../../types/song";
import { useCopy } from "../../i18n";

export function SongDetails({
  song,
  loadedComments,
  totalComments,
  cacheHit,
}: {
  song: SongCandidate | null;
  loadedComments: number;
  totalComments: number;
  cacheHit: boolean;
}) {
  const { t, formatCount } = useCopy();
  if (!song) return null;

  return (
    <section className="now-reading-card">
      <div className="now-cover">
        {song.cover_url ? (
          <img src={`${song.cover_url}?param=260y260`} alt="" />
        ) : (
          <span>♪</span>
        )}
      </div>
      <div className="now-main">
        <p className="section-kicker">Now Reading</p>
        <h2>{song.song_name}</h2>
        <p className="now-artist">
          {song.artist_names.join(" / ") || t("未知歌手")}
        </p>
        <p className="now-note">{t("正在听见这首歌在云村里的回声。")}</p>
      </div>
      <dl className="now-stats">
        <div>
          <dt>{t("专辑")}</dt>
          <dd>{song.album_name || t("未知专辑")}</dd>
        </div>
        <div>
          <dt>{t("已加载")}</dt>
          <dd>{formatCount(loadedComments, "comment")}</dd>
        </div>
        <div>
          <dt>{t("全部评论")}</dt>
          <dd>{totalComments || t("待确认")}</dd>
        </div>
        <div>
          <dt>{t("来源")}</dt>
          <dd>{cacheHit ? t("有缓存") : t("实时获取")}</dd>
        </div>
      </dl>
    </section>
  );
}

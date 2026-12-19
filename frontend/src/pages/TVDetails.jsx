import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { fetchTVShowDetails } from "../utils/tmdbApi";
import { fetchAnimeDetails } from "../utils/otakuApi";
import { formatRating } from "../utils/formatters";

import PageSkeleton from "../components/ui/PageSkeleton";
import ErrorMessage from "../components/ui/ErrorMessage";
import axios from "axios";
import { useAuth, useUser } from "@clerk/clerk-react";
import { useTheme } from "../context/ThemeContext";
import MovieCard from "../components/media/MovieCard";
import ContentRow, { ContentRowItem } from "../components/media/ContentRow";
import { LiquidGlassPill } from "../components/ui/LiquidTabs";
import useLiquidPill from "../hooks/useLiquidPill";

const API_URL = import.meta.env.VITE_API_URL;
const TMDB_IMAGE_BASE =
  import.meta.env.VITE_TMDB_CAST_IMAGE_BASE_URL ||
  "https://image.tmdb.org/t/p/w185";

function TVDetails() {
  const { id } = useParams(); // This is TMDB ID
  const navigate = useNavigate();
  const { getToken } = useAuth();
  const { isSignedIn } = useUser();
  const { isAnimeMode } = useTheme();

  const [show, setShow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [watchlistLoading, setWatchlistLoading] = useState(false);
  const [isOverviewExpanded, setIsOverviewExpanded] = useState(false);
  const [isOverviewAnimating, setIsOverviewAnimating] = useState(false);
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [episodeLimit, setEpisodeLimit] = useState(33);
  const [toastMsg, setToastMsg] = useState(null);
  const overviewTimerRef = useRef(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    const timer = loaderTimerRef.current;
    return () => {
      if (overviewTimerRef.current) clearTimeout(overviewTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (timer) clearTimeout(timer);
    };
  }, []);

  const showInlineError = (msg) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 3500);
  };
  const loaderTimerRef = useRef(null);
  const activeSeasonKey = selectedSeason || show?.currentSeason || 1;
  const { containerRef: seasonTrackRef, setItemRef: setSeasonRef, pillState: seasonPill } = useLiquidPill(
    activeSeasonKey,
    [show?.tmdbId, show?.seasonsData?.length]
  );

  useEffect(() => {
    if (show) {
      if (isAnimeMode && show.currentSeason) {
        setSelectedSeason(show.currentSeason);
      } else {
        setSelectedSeason(1);
      }
    }
  }, [show, isAnimeMode]);

  useEffect(() => {
    setEpisodeLimit(33);
  }, [selectedSeason]);

  useEffect(() => {
    window.scrollTo(0, 0);
    loadShowDetails();
    if (isSignedIn) {
      checkWatchlist();
    }
  }, [id, isSignedIn]);

  const loadShowDetails = async () => {
    try {
      setLoading(true);
      setError(null);

      // Reset previous show while loading next
      setError(null);

      let showData;
      if (isAnimeMode) {
        showData = await fetchAnimeDetails(id);
      } else {
        showData = await fetchTVShowDetails(id);
      }

      if (!showData) {
        throw new Error(isAnimeMode ? "Anime not found" : "TV show not found");
      }

      setShow(showData);
    } catch (err) {
      setError(err.message);
    } finally {
      if (loaderTimerRef.current) clearTimeout(loaderTimerRef.current);
      setLoading(false);
    }
  };

  const checkWatchlist = async () => {
    try {
      const token = await getToken();
      const response = await axios.get(
        `${API_URL}/favorites/check/${id}?anime=${isAnimeMode}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      setIsInWatchlist(response.data.isFavorite);
    } catch (error) {
      console.error("Failed to check watchlist:", error);
    }
  };

  const toggleWatchlist = async () => {
    if (!isSignedIn) {
      navigate("/login");
      return;
    }

    setWatchlistLoading(true);

    try {
      const token = await getToken();

      if (!token) {
        showInlineError("Authentication failed. Please sign in again.");
        navigate("/login");
        return;
      }

      const config = {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      };

      if (isInWatchlist) {
        await axios.delete(
          `${API_URL}/favorites/remove/${id}?anime=${isAnimeMode}`,
          config,
        );
        setIsInWatchlist(false);
      } else {
        await axios.post(
          `${API_URL}/favorites/add`,
          {
            mediaId: id,
            title: show.title,
            posterPath: show.url,
            rating: show.rating,
            year: show.year,
            mediaType: isAnimeMode && show.format === "MOVIE" ? "movie" : "tv",
            isAnime: isAnimeMode,
          },
          config,
        );
        setIsInWatchlist(true);
      }
    } catch (error) {
      console.error("Watchlist error:", error);
      const errorMsg =
        error.response?.data?.error || "Failed to update My List";
      showInlineError(errorMsg);
    } finally {
      setWatchlistLoading(false);
    }
  };

  const toggleOverview = () => {
    setIsOverviewExpanded(!isOverviewExpanded);
    setIsOverviewAnimating(true);
    if (overviewTimerRef.current) clearTimeout(overviewTimerRef.current);
    overviewTimerRef.current = setTimeout(() => setIsOverviewAnimating(false), 500);
  };

  const handleWatchFirstEpisode = () => {
    if (show.format === "MOVIE") {
      navigate(
        `/watch?id=${show.tmdbId}&type=${isAnimeMode ? "anime" : "movie"}`,
      );
    } else {
      navigate(
        `/watch?id=${show.tmdbId}&type=${isAnimeMode ? "anime" : "tv"}&season=${selectedSeason}&episode=1`,
      );
    }
  };

  if (loading) {
    return <PageSkeleton type="details" />;
  }

  if (error || !show) {
    return (
      <div className="min-h-screen bg-bone dark:bg-obsidian transition-colors duration-200">
        <ErrorMessage
          message={error || "Show not found"}
          onRetry={loadShowDetails}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bone dark:bg-obsidian transition-colors duration-200">
      {toastMsg && (
        <div role="alert" className="fixed bottom-4 right-4 z-[120] bg-ink dark:bg-paper text-paper dark:text-ink px-4 py-2.5 rounded-full text-xs font-mono font-semibold shadow-xl">
          {toastMsg}
        </div>
      )}
      {/* Full-Bleed Editorial Hero Backdrop */}
      <div className="-mt-14 sm:-mt-16 md:-mt-[72px] bg-bone dark:bg-obsidian transition-colors duration-200">
        <section className="relative w-full h-[60vh] sm:h-[65vh] md:h-[70vh] lg:h-[80vh] min-h-[420px] overflow-hidden bg-obsidian text-paper editorial-grid flex items-end">
          <div className="absolute inset-0 bg-gradient-to-r from-obsidian/95 via-obsidian/70 to-obsidian/20 z-10" />
          <div className="absolute bottom-0 left-0 right-0 h-32 sm:h-40 bg-gradient-to-t from-obsidian via-obsidian/80 to-transparent z-10" />

          {show.backdrop && (
            <img
              src={show.backdrop}
              alt={show.title}
              className="absolute inset-0 w-full h-full object-cover object-top sm:object-center opacity-80"
            />
          )}

          <div className="absolute inset-0 editorial-grid opacity-30 pointer-events-none z-10" />

          <div className="relative z-20 w-full pb-6 sm:pb-8 lg:pb-10 pt-20 sm:pt-24">
            <div className="container-custom">
            <p className="font-cursive text-xl sm:text-2xl text-amber-200/90 leading-none mb-1.5">
              {isAnimeMode ? "AniTv+ Archive" : "Series Edition"}
            </p>
            <h1 className="font-display font-extrabold text-2xl sm:text-4xl lg:text-5xl uppercase tracking-tight text-paper mb-3 leading-tight">
              {show.title}{" "}
              {show.year && (
                <span className="font-mono text-lg sm:text-2xl text-paper/65 font-semibold">
                  ({show.year})
                </span>
              )}
            </h1>

            {/* Metadata */}
            <div className="flex flex-wrap items-center gap-2 mb-4">
              {show.rating && (
                <span className="inline-flex items-center gap-1 bg-terracotta text-paper px-2.5 py-1 rounded-full font-mono text-xs font-bold">
                  ★ {formatRating(show.rating)}
                </span>
              )}
              {show.format === "MOVIE" ? (
                <span className="font-mono text-xs text-paper/90 bg-white/10 border border-white/15 px-3 py-1 rounded-full backdrop-blur-sm">
                  Movie
                </span>
              ) : show.seasons ? (
                <span className="font-mono text-xs text-paper/90 bg-white/10 border border-white/15 px-3 py-1 rounded-full backdrop-blur-sm">
                  {show.seasons} Season{show.seasons > 1 ? "s" : ""}
                </span>
              ) : null}
              {show.format !== "MOVIE" && show.episodes && (
                <span className="font-mono text-xs text-paper/90 bg-white/10 border border-white/15 px-3 py-1 rounded-full backdrop-blur-sm">
                  {show.episodes} Episodes
                </span>
              )}
              {show.genres && show.genres.length > 0 && (
                <span className="font-mono text-xs text-paper/90 bg-white/10 border border-white/15 px-3 py-1 rounded-full backdrop-blur-sm line-clamp-1">
                  {show.genres.slice(0, 3).map((g) => g.name).join(" · ")}
                </span>
              )}
            </div>

            {/* Collapsible Overview (Tablet/Desktop) */}
            {show.overview && (
              <div className="hidden sm:block max-w-2xl mb-5">
                <div
                  className={`transition-[max-height] duration-300 ease-in-out overflow-hidden ${
                    isOverviewExpanded ? "max-h-[1000px]" : "max-h-[4.75rem]"
                  }`}
                >
                  <p
                    className={`font-serif italic text-paper/80 text-base lg:text-lg leading-relaxed ${
                      !isOverviewExpanded && !isOverviewAnimating ? "line-clamp-3" : ""
                    }`}
                  >
                    {show.overview}
                  </p>
                </div>
                {show.overview.length > 200 && (
                  <button
                    type="button"
                    onClick={toggleOverview}
                    className="font-mono text-xs text-amber-200 hover:text-paper font-semibold mt-1.5 cursor-pointer"
                  >
                    {isOverviewExpanded ? "Show Less ↑" : "Read More ↓"}
                  </button>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={handleWatchFirstEpisode}
                className="h-10 sm:h-11 btn-liquid-primary font-display font-bold text-xs sm:text-sm uppercase tracking-wider px-5 sm:px-6 rounded-full flex items-center gap-2 cursor-pointer"
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
                <span className="hidden xs:inline">
                  {show.format === "MOVIE" ? "Play Now" : `Play S${selectedSeason} E1`}
                </span>
                <span className="xs:hidden">Play</span>
              </button>

              {isSignedIn && (
                <button
                  type="button"
                  onClick={toggleWatchlist}
                  disabled={watchlistLoading}
                  className={`h-10 sm:h-11 px-4 sm:px-6 rounded-full font-mono text-xs sm:text-sm font-semibold flex items-center gap-2 disabled:opacity-50 cursor-pointer ${
                    isInWatchlist
                      ? "btn-liquid-sage"
                      : "btn-liquid-overlay"
                  }`}
                >
                  <svg className="w-4 h-4" fill={isInWatchlist ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                  </svg>
                  <span className="hidden sm:inline">
                    {isInWatchlist ? "In My List" : "Add to My List"}
                  </span>
                  <span className="sm:hidden">
                    {isInWatchlist ? "Saved" : "Save"}
                  </span>
                </button>
              )}

              {show.trailer && (
                <a
                  href={`https://www.youtube.com/watch?v=${show.trailer}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 sm:h-11 btn-liquid-overlay px-4 sm:px-6 rounded-full font-mono text-xs sm:text-sm font-semibold flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M10 15l5.19-3L10 9v6m11.56-7.83c.13.47.22 1.1.28 1.9.07.8.1 1.49.1 2.09L22 12c0 2.19-.16 3.8-.44 4.83-.25.9-.83 1.48-1.73 1.73-.47.13-1.33.22-2.65.28-1.3.07-2.49.1-3.59.1L12 19c-4.19 0-6.8-.16-7.83-.44-.9-.25-1.48-.83-1.73-1.73-.13-.47-.22-1.1-.28-1.9-.07-.8-.1-1.49-.1-2.09L2 12c0-2.19.16-3.8.44-4.83.25-.9.83-1.48 1.73-1.73.47-.13 1.33-.22 2.65-.28 1.3-.07 2.49-.1 3.59-.1L12 5c4.19 0 6.8.16 7.83.44.9.25 1.48.83 1.73 1.73z" />
                  </svg>
                  <span>Trailer</span>
                </a>
              )}
            </div>
            </div>
          </div>
        </section>
      </div>

      <div className="container-custom py-6 sm:py-8 lg:py-10 space-y-6 sm:space-y-8">
        {/* Content Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 order-2 lg:order-1 flex flex-col gap-6">
            {/* Overview for Mobile */}
            {show.overview && (
              <div className="sm:hidden bg-paper dark:bg-charcoal rounded-2xl p-5 border border-ink/10 dark:border-white/10">
                <h2 className="font-display font-bold text-base uppercase text-ink dark:text-paper mb-2">
                  Overview
                </h2>
                <div
                  className={`transition-[max-height] duration-300 ease-in-out overflow-hidden ${
                    isOverviewExpanded ? "max-h-[1000px]" : "max-h-[4.5rem]"
                  }`}
                >
                  <p
                    className={`font-serif italic text-ink/80 dark:text-white/80 text-sm leading-relaxed ${
                      !isOverviewExpanded && !isOverviewAnimating ? "line-clamp-4" : ""
                    }`}
                  >
                    {show.overview}
                  </p>
                </div>
                {show.overview.length > 150 && (
                  <button
                    type="button"
                    onClick={toggleOverview}
                    className="font-mono text-xs text-terracotta font-semibold mt-2 cursor-pointer"
                  >
                    {isOverviewExpanded ? "Less ↑" : "More ↓"}
                  </button>
                )}
              </div>
            )}

            {/* Episodes Section */}
            {show.format !== "MOVIE" && (
              <div className="bg-paper dark:bg-charcoal rounded-2xl p-5 sm:p-6 border border-ink/10 dark:border-white/10">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-terracotta dark:text-[#E56347] font-bold">
                      Episode Index
                    </p>
                    <h2 className="font-display font-extrabold text-xl uppercase tracking-tight text-ink dark:text-paper">
                      Episodes
                    </h2>
                  </div>
                </div>

                {/* Season Selection Pills */}
                <div className="mb-5 pb-3 border-b border-ink/10 dark:border-white/10 overflow-x-auto no-scrollbar">
                  <div
                    ref={seasonTrackRef}
                    className="inline-flex items-center gap-1 p-1 rounded-full liquid-glass-track min-w-max"
                  >
                    <LiquidGlassPill pillState={seasonPill} className="rounded-full" />
                    {show.seasonsData?.filter((s) => s.season_number > 0).map((seasonData, i) => {
                      const seasonNum = seasonData.season_number;
                      const isActive = activeSeasonKey === seasonNum;
                      return (
                        <button
                          key={i}
                          ref={setSeasonRef(seasonNum)}
                          type="button"
                          onClick={() => setSelectedSeason(seasonNum)}
                          className={`relative z-10 whitespace-nowrap h-8 px-3.5 rounded-full font-mono text-xs font-semibold transition-colors duration-200 cursor-pointer ${
                            isActive
                              ? "text-paper dark:text-white"
                              : "text-ink/70 dark:text-white/70 hover:text-ink dark:hover:text-white"
                          }`}
                        >
                          {seasonData.name || `Season ${seasonNum}`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Episodes Grid */}
                {(() => {
                  const targetSeason = show.seasonsData?.find(
                    (s) => s.season_number === selectedSeason,
                  );
                  const totalEpCount = isAnimeMode
                    ? show.episodes || 1
                    : targetSeason?.episode_count || 1;
                  const epCount = Math.min(totalEpCount, episodeLimit);

                  return (
                    <div className="w-full">
                      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3">
                        {[...Array(epCount)].map((_, i) => {
                          const epNum = i + 1;
                          return (
                            <button
                              key={i}
                              type="button"
                              onClick={() =>
                                navigate(
                                  `/watch?id=${show.tmdbId}&type=${isAnimeMode ? "anime" : "tv"}&season=${selectedSeason}&episode=${epNum}`,
                                )
                              }
                              className="relative flex items-center justify-between gap-2 btn-liquid-glass text-ink dark:text-paper px-3.5 py-2.5 rounded-full group cursor-pointer text-left"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="font-mono text-xs font-bold w-7 h-7 rounded-full bg-paper dark:bg-charcoal border border-ink/10 dark:border-white/10 group-hover:bg-terracotta group-hover:text-paper group-hover:border-terracotta flex items-center justify-center shrink-0 transition-colors">
                                  {String(epNum).padStart(2, "0")}
                                </span>
                                <div className="min-w-0">
                                  <span className="block font-sans text-xs sm:text-sm font-semibold group-hover:text-terracotta dark:group-hover:text-[#E56347] truncate">
                                    Ep {epNum}
                                  </span>
                                  <span className="block font-mono text-[10px] text-ink/50 dark:text-white/50">
                                    S{selectedSeason}
                                  </span>
                                </div>
                              </div>
                              <svg className="w-3.5 h-3.5 text-ink/35 dark:text-white/35 group-hover:text-terracotta shrink-0 transition-colors" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M8 5v14l11-7z" />
                              </svg>
                            </button>
                          );
                        })}
                      </div>

                      {episodeLimit < totalEpCount && (
                        <div className="mt-5 flex justify-center">
                          <button
                            type="button"
                            onClick={() => setEpisodeLimit((prev) => prev + 33)}
                            className="btn-liquid-glass font-mono text-xs font-semibold py-2.5 px-5 rounded-full cursor-pointer"
                          >
                            Load More Episodes
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Cast / Characters */}
            {show.cast && show.cast.length > 0 && (
              <div className="bg-paper dark:bg-charcoal rounded-2xl p-5 sm:p-6 border border-ink/10 dark:border-white/10">
                <h3 className="font-display font-bold text-base sm:text-lg uppercase text-ink dark:text-paper mb-4">
                  {isAnimeMode ? "Characters" : "Cast"}
                </h3>
                <div className="grid grid-cols-4 xs:grid-cols-5 sm:grid-cols-6 md:grid-cols-7 lg:grid-cols-8 gap-2.5 sm:gap-3">
                  {show.cast.map((member, index) => (
                    <div key={index} className="flex flex-col items-center text-center group">
                      <div className="w-full aspect-square rounded-xl sm:rounded-2xl overflow-hidden bg-bone dark:bg-charcoalLight border border-ink/10 dark:border-white/10 group-hover:border-terracotta mb-1.5 transition-colors">
                        {member.profile_path ? (
                          <img
                            src={
                              member.profile_path.startsWith("http")
                                ? member.profile_path
                                : `${TMDB_IMAGE_BASE}${member.profile_path}`
                            }
                            alt={member.name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <svg className="w-7 h-7 text-ink/25 dark:text-white/25" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                            </svg>
                          </div>
                        )}
                      </div>
                      <p className="font-sans text-[11px] sm:text-xs leading-tight font-medium text-ink/80 dark:text-white/80 line-clamp-2">
                        {member.name}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Creator */}
            {show.creator && (
              <div className="bg-paper dark:bg-charcoal rounded-2xl p-5 sm:p-6 border border-ink/10 dark:border-white/10">
                <h3 className="font-display font-bold text-base sm:text-lg uppercase text-ink dark:text-paper mb-3">
                  Creator
                </h3>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden bg-bone dark:bg-charcoalLight border border-ink/10 dark:border-white/10 shrink-0">
                    {show.creator.profile_path ? (
                      <img
                        src={
                          show.creator.profile_path.startsWith("http")
                            ? show.creator.profile_path
                            : `${TMDB_IMAGE_BASE}${show.creator.profile_path}`
                        }
                        alt={show.creator.name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <svg className="w-8 h-8 text-ink/25 dark:text-white/25" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-ink/50 dark:text-white/50">Created By</p>
                    <p className="font-sans font-semibold text-base text-ink dark:text-paper">
                      {show.creator.name}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="order-1 lg:order-2 space-y-5">
            {show.url && (
              <div className="rounded-2xl overflow-hidden border border-ink/10 dark:border-white/10 bg-paper dark:bg-charcoal max-w-xs mx-auto lg:max-w-full">
                <img
                  src={show.url}
                  alt={show.title}
                  className="w-full h-auto object-cover"
                />
              </div>
            )}

            <div className="bg-paper dark:bg-charcoal rounded-2xl p-5 border border-ink/10 dark:border-white/10">
              <h3 className="font-display font-bold text-sm uppercase tracking-wider text-ink dark:text-paper mb-3 flex items-center gap-2">
                <span className="w-1.5 h-4 bg-terracotta rounded-full" />
                Technical Details
              </h3>
              <div className="flex flex-col divide-y divide-ink/8 dark:divide-white/8 font-mono text-xs">
                {show.year && (
                  <div className="py-3 flex items-center justify-between">
                    <span className="text-ink/55 dark:text-white/55 uppercase">First Aired</span>
                    <span className="text-ink dark:text-paper font-bold">{show.year}</span>
                  </div>
                )}
                {show.seasons && (
                  <div className="py-3 flex items-center justify-between">
                    <span className="text-ink/55 dark:text-white/55 uppercase">Seasons</span>
                    <span className="text-ink dark:text-paper font-bold">{show.seasons}</span>
                  </div>
                )}
                {show.episodes && (
                  <div className="py-3 flex items-center justify-between">
                    <span className="text-ink/55 dark:text-white/55 uppercase">Episodes</span>
                    <span className="text-ink dark:text-paper font-bold">{show.episodes}</span>
                  </div>
                )}
                {show.rating && (
                  <div className="py-3 flex items-center justify-between">
                    <span className="text-ink/55 dark:text-white/55 uppercase">Rating</span>
                    <span className="text-terracotta dark:text-[#E56347] font-bold">{show.rating} / 10</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Related Content / Seasons (Anime Only) */}
        {show.related && show.related.length > 0 && isAnimeMode && (
          <ContentRow title="Related Content / Seasons">
            {show.related.map((item, index) => (
              <ContentRowItem key={`related-${item.tmdbId}-${index}`}>
                <MovieCard
                  title={item.title}
                  poster={item.url}
                  rating={item.rating}
                  year={item.year}
                  mediaId={item.tmdbId}
                  tmdbId={item.tmdbId}
                  type="anime"
                  format={item.format}
                />
                <p className="text-center font-mono text-[10px] mt-1.5 text-terracotta dark:text-[#E56347] font-bold uppercase tracking-wider">
                  {item.relationType}
                </p>
              </ContentRowItem>
            ))}
          </ContentRow>
        )}

        {/* Recommendations (Anime Only) */}
        {isAnimeMode &&
          show.recommendations &&
          show.recommendations.length > 0 && (
            <ContentRow title="Recommended For You">
              {show.recommendations.map((rec) => (
                <ContentRowItem key={rec.tmdbId}>
                  <MovieCard
                    title={rec.title}
                    poster={rec.url}
                    rating={rec.rating}
                    year={rec.year}
                    tmdbId={rec.tmdbId}
                    type="anime"
                    format={rec.format}
                  />
                </ContentRowItem>
              ))}
            </ContentRow>
          )}
      </div>
    </div>
  );
}

export default TVDetails;

// How patient Cravio is with an AI provider before silently handing over to the next one.

/** First words within 2.5s for quick questions and Live Voice, 4.5s for full advisory answers. */
export function advisoryFirstWordsMs(quick: boolean): number {
  return quick ? 2_500 : 4_500;
}

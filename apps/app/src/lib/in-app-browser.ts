/**
 * Whether the page is open inside another app, such as Instagram or LinkedIn.
 * Google refuses to sign anyone in there, so people need their own browser.
 */
export const isInAppBrowser = (userAgent: string): boolean =>
	/FBAN|FBAV|Instagram|LinkedInApp|BytedanceWebview|musical_ly|TikTok|Snapchat|Pinterest\/|MicroMessenger|\bLine\/|; wv\)/i.test(
		userAgent,
	);

// Opens the app's /save page with this page's address and the selected words.
// The extension holds no account and sends nothing itself: the app, where the
// user is signed in, shows what will be saved and saves it. Both travel after
// the "#", which browsers don't send to servers.

const APP = chrome.runtime.getManifest().homepage_url;

const MENU = [
	{ id: "quote", title: "Save quote", contexts: ["selection"] },
	{ id: "page", title: "Save page", contexts: ["page"] },
	{ id: "link", title: "Save linked page", contexts: ["link"] },
];

chrome.runtime.onInstalled.addListener(() => {
	chrome.contextMenus.removeAll(() => {
		for (const item of MENU) chrome.contextMenus.create(item);
	});
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
	if (info.menuItemId === "link") return open(info.linkUrl, "", tab);
	const words =
		info.menuItemId === "quote"
			? (await selectedWords(tab)) || info.selectionText
			: "";
	return open(info.pageUrl, words, tab);
});

chrome.action.onClicked.addListener(async (tab) =>
	open(tab.url, await selectedWords(tab), tab),
);

/** The menu's own copy of a selection can run paragraphs together. */
async function selectedWords(tab) {
	try {
		const [frame] = await chrome.scripting.executeScript({
			target: { tabId: tab.id },
			func: () => getSelection()?.toString() ?? "",
		});
		return frame?.result ?? "";
	} catch {
		// Pages extensions can't read, such as the browser's own.
		return "";
	}
}

function open(url, words, tab) {
	const sent = new URLSearchParams({ url: url ?? "" });
	if (words) sent.set("text", words.slice(0, 2000));
	return chrome.tabs.create({
		url: `${new URL("save", APP)}#${sent}`,
		index: tab ? tab.index + 1 : undefined,
	});
}

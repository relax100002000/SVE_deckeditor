/*
	Shadowverse EVOLVE 官網卡表 → sve_raw.json
	用法：瀏覽器開 https://shadowverse-evolve.com/cardlist/ ，在 DevTools Console 貼上本檔執行。
	約 700 頁、20 分鐘左右；為避免造成官網負擔，請不要調高同時連線數。
	完成後自動下載 sve_raw.json，再執行 python tools/build_card_info.py <sve_raw.json>
*/
(async () => {
	const S = { sets: [], cards: {}, titles: {}, icons: {}, err: [] };
	const CLASSES = ['エルフ', 'ロイヤル', 'ウィッチ', 'ドラゴン', 'ナイトメア', 'ビショップ', 'ニュートラル'];
	const sleep = ms => new Promise(r => setTimeout(r, ms));
	const get = async u => {
		for (let i = 0; i < 4; i++) {
			try { const r = await fetch(u); if (r.ok) return await r.text(); } catch (e) {}
			await sleep(1500 * (i + 1));
		}
		S.err.push(u); return '';
	};
	const dom = t => new DOMParser().parseFromString(t, 'text/html');
	// 効果文：圖示 → {檔名}
	const txt = el => {
		if (!el) return '';
		const c = el.cloneNode(true);
		c.querySelectorAll('img').forEach(i => {
			const f = i.getAttribute('src').split('/').pop().replace('.png', '');
			S.icons[f] = i.alt || '';
			i.replaceWith('{' + f.replace('icon_', '') + '}');
		});
		c.querySelectorAll('br').forEach(b => b.replaceWith('\n'));
		return c.textContent.replace(/\n[ \t]*\n/g, '\n').replace(/\n+/g, '\n').trim();
	};
	const parse = (t, cls) => {
		let n = 0;
		dom(t).querySelectorAll('li a[href*="cardno="]').forEach(a => {
			const no = a.querySelector('.number')?.textContent.trim();
			if (!no) return;
			n++;
			const val = k => {
				const e = a.querySelector('.status-Item-' + k);
				if (!e) return '';
				const c = e.cloneNode(true); c.querySelector('.heading')?.remove();
				return c.textContent.trim();
			};
			S.cards[no] = {
				no, cls, name: a.querySelector('.ttl').textContent.trim(),
				st: [...a.querySelectorAll('.status-Item')].filter(x => !x.querySelector('.heading')).map(x => x.textContent.trim()),
				cost: val('Cost'), atk: val('Power'), hp: val('Hp'), text: txt(a.querySelector('.detail')),
				img: [...a.querySelectorAll('.img img')].map(i => i.getAttribute('src').replace('/wordpress/wp-content/images/cardlist/', ''))
			};
		});
		return n;
	};

	const form = dom(await get('/cardlist/'));
	S.sets = [...form.querySelectorAll('select[name=expansion_name] option')].filter(o => o.value).map(o => [o.value, o.textContent.trim()]);
	const titles = [...form.querySelectorAll('select[name=title] option')].filter(o => o.value).map(o => o.value);

	const jobs = [];
	const add = async (qs, cls, title) => {
		const m = (await get('/cardlist/cardsearch/?' + qs + '&view=text')).match(/max_page = (\d+)/);
		for (let p = 1; p <= +(m ? m[1] : 1); p++) jobs.push([qs, cls, title, p]);
	};
	for (const c of CLASSES) await add('class[]=' + encodeURIComponent(c), c);
	for (const t of titles) await add('title=' + encodeURIComponent(t), '', t);

	let i = 0;
	await Promise.all([0, 1, 2, 3].map(async () => {
		while (i < jobs.length) {
			const [qs, cls, title, p] = jobs[i++];
			const t = await get('/cardlist/cardsearch_ex?' + qs + '&view=' + (title ? 'image' : 'text') + '&page=' + p);
			if (title) for (const m of t.matchAll(/cardno=([^&"]+)/g)) S.titles[decodeURIComponent(m[1])] = title;
			else if (!parse(t, cls)) S.err.push('empty ' + qs + ' p' + p);
			if (i % 25 == 0) console.log(i + ' / ' + jobs.length);
			await sleep(120);
		}
	}));
	console.log('cards: ' + Object.keys(S.cards).length + ', errors: ' + S.err.length, S.err);
	const a = document.createElement('a');
	a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' }));
	a.download = 'sve_raw.json';
	a.click();
})();

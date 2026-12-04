/* Breachline: mash keys on the left, watch the "hack" happen on the right.
   Every key completes the next chunk of a phase. Enter runs the phase once it is written, and you can type the next one while it plays. */
(() => {
    'use strict';

    const $ = (id) => document.getElementById(id);
    const rand = (a, b) => a + Math.random() * (b - a);
    const randi = (a, b) => Math.floor(rand(a, b + 1));
    const pick = (a) => a[(Math.random() * a.length) | 0];
    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const lerp = (a, b, k) => a + (b - a) * k;
    const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
    const hex = (n) => Array.from({ length: n }, () => '0123456789abcdef'[(Math.random() * 16) | 0]).join('');
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    // Fictional targets on the reserved .example domain.
    const TARGETS = [
        { name: 'Umbral Dynamics', host: 'gw.umbral.example' },
        { name: 'Oberon Deep Storage', host: 'vault.oberon.example' },
        { name: 'Halcyon Grid Authority', host: 'scada.halcyon.example' },
        { name: 'Nimbus Orbital Freight', host: 'ops.nimbus.example' },
        { name: 'Vesper Mutual', host: 'core.vesper.example' },
        { name: 'Cobalt Archive Trust', host: 'files.cobalt.example' },
    ];

    // ------------------------------------------------------------------ the script
    // Written against the fictional "ghostwire" toolkit: it reads like a program and does nothing real.
    const STAGES = [
        { id: 'relay', name: 'relay chain', title: 'bounce around the world first', code: `from __future__ import annotations
import asyncio, sys
from ghostwire import recon, net, crypto, ops, facility
from ghostwire.stealth import Mask, Jitter, RelayChain
from ghostwire.ui import Console, Table

TARGET: str = "{HOST}"
CIDR: str = "10.44.0.0/16"
console = Console(theme="plain", log_file="ghost.log", timestamps=True, level="info")

chain = RelayChain.build(
    hops=["reykjavik", "tallinn", "osaka", "santiago", "nairobi", "lisbon"],
    rotate_every_s=90, jitter=Jitter(low_ms=120, high_ms=340), cover_traffic="video",
)
mask = Mask(chain=chain, ttl_profile="residential", fingerprint="browser:stable")
await chain.connect(timeout_s=30, on_hop=lambda h: console.info(f"hop {h.index} {h.city} up"))
console.ok(f"chain up :: exit {chain.exit.city}")
` },
        { id: 'recon', name: 'recon', title: 'map the perimeter', code: `async def sweep(cidr: str) -> AsyncIterator[recon.Host]:
    scanner = recon.Sweep(cidr, mask=mask, passive=True, concurrency=64, dedupe=True)
    async for host in scanner.discover(timeout_s=4.0, resolve_names=True):
        if host.alive and not host.honeypot:
            yield ops.mark(host, tag="perimeter", notes=host.os_guess)

perimeter = [h async for h in sweep(CIDR)]
gateway = recon.pick(perimeter, role="gateway", prefer=("linux", "edge"))
console.ok(f"{len(perimeter)} live hosts, gateway {gateway.addr}")
` },
        { id: 'ports', name: 'port scan', title: 'knock on every door, quietly', code: `def knock(host: recon.Host, ports: range = range(1, 1 << 14), timeout_s: float = 0.08) -> list[net.Service]:
    found: list[net.Service] = []
    for port in net.shuffle(ports, seed=mask.seed):
        reply = net.Probe(host, port, profile="half-open", ttl=mask.ttl()).send(timeout_s=timeout_s)
        if reply and reply.accepted:
            found.append(net.Service(port=port, banner=net.banner(host, port, read_bytes=256)))
        mask.sleep()
    return sorted(found, key=lambda s: s.port)

doors = knock(gateway)
console.table(Table.from_rows(doors, columns=("port", "state", "service", "version")))
` },
        { id: 'wall', name: 'firewall', title: 'take down the wall', code: `firewall = net.Firewall(gateway, vendor=recon.fingerprint(gateway, kind="firewall"))
ruleset = firewall.export_ruleset(via=doors[0], format="normalised", include_disabled=False)
for rule in ruleset.sorted(by="priority", descending=False):
    if rule.action == "DROP" and rule.matches(mask.signature):
        firewall.stage(ops.Patch.allow(rule, signature=mask.signature), before=rule.index)
        console.warn(f"rule {rule.index:04d} patched")
firewall.commit(dry_run=False, restore_on_exit=True)
tunnel = firewall.open_tunnel(port=4443, keepalive_s=20)
` },
        { id: 'crack', name: 'credentials', title: 'borrow an identity', code: `vault = ops.connect(gateway, via=tunnel, user_agent=mask.fingerprint)
account = vault.accounts(match="svc_*", sort_by="last_login").least_watched()
cracker = ops.Solver(
    target=account.credential, wordlists=["leaks.txt", "seasons.rules"],
    workers=ops.lease_gpus(count=8, region="nowhere"), checkpoint_every_s=15,
)
while not cracker.done:
    cracker.step(batch=1 << 24)
    console.status(f"{cracker.rate_human} :: {cracker.tried:,} tried")
session = vault.login(account.name, cracker.result, remember=False)
` },
        { id: 'cams', name: 'cameras', title: 'blind the eyes', code: `cameras = session.facility.cameras(zone="*", include_offline=False)
for cam in cameras:
    recording = cam.record(duration_s=90, quality="source")
    cam.substitute(facility.Loop(recording, crossfade_s=0.4, timestamp="live", seamless=True))
    console.warn(f"{cam.id} looping {cam.loop.duration_s}s")
assert all(cam.substituted for cam in cameras), "a camera is still live"
` },
        { id: 'doors', name: 'door locks', title: 'walk in like you work there', code: `readers = facility.AccessBus(session, bus="rs485-a").readers(zone=["B", "SR"])
path = facility.route(readers, start="loading dock", goal="server room", avoid=("lobby",))
for door in path.doors:
    door.hold_open(seconds=240, log_as="maintenance", restore_on_exit=True)
    console.warn(f"{door.id} held open")
console.ok(f"path clear :: {len(path.doors)} doors, {path.walk_time_s}s walk")
` },
        { id: 'alarms', name: 'alarms', title: 'keep it quiet', code: `panel = facility.AlarmPanel(session, model=recon.fingerprint(gateway, kind="alarm"))
for zone in panel.zones(state="armed"):
    if zone.on_path(path):
        panel.bypass(zone, duration_s=600, report_as="sensor maintenance")
        console.warn(f"zone {zone.number} bypassed")
panel.monitoring.replay_heartbeat(interval_s=30, until=ops.session_end)
console.ok("alarms quiet")
` },
        { id: 'decrypt', name: 'decrypt', title: 'open the files', code: `archive = session.fs.open("/srv/archive/orpheus.enc", mode="rb", buffering=1 << 20)
header = crypto.Header.parse(archive.read(4096))
key = crypto.derive(session.keyring["archive-master"], salt=header.salt, rounds=header.rounds)
document = crypto.AES256_GCM(key).open(archive.body, tag=header.tag, associated=header.aad)
console.page(document.lines()[:12], title="ORPHEUS", wrap=False)
` },
        { id: 'trace', name: 'trace', title: 'they noticed. lose them', code: `watch = ops.TraceWatch(chain, sensitivity="high", poll_ms=250)
async for alert in watch.alerts():
    if alert.depth >= chain.length // 2:
        await chain.rotate(keep_session=True, new_exit=net.random_exit(exclude=chain.cities))
        console.warn(f"trace at hop {alert.depth}/{chain.length}, chain rotated")
    if alert.lost:
        break
console.ok("trace lost")
` },
        { id: 'exfil', name: 'exfiltrate', title: 'take what we came for', code: `drop = net.DeadDrop("ghost://relay-7", chunk_bytes=1 << 16, verify=True)
payload = session.fs.glob("/srv/archive/**/*.{pdf,db,key,mbox}", follow_links=False)
with drop.channel(cover="video", bitrate_cap="400M", resume=True) as channel:
    for item in payload:
        for block in item.chunks(drop.chunk_bytes):
            channel.send(crypto.seal(block, mask.session_key))
        console.info(f"sent {item.name:<24}{item.size_human:>8}")
` },
        { id: 'sat', name: 'uplink', title: 'buy some sky', code: `satellite = net.uplink.acquire(constellation="LEO-relay", lease="borrowed", min_elevation_deg=25)
satellite.slew(to=recon.geo(gateway), max_rate_deg_s=0.6)
while satellite.snr < 0.95:
    satellite.trim(azimuth=+0.02, elevation=-0.01)
    console.status(f"snr {satellite.snr:.0%}")
chain.append(satellite, position="exit")
` },
        { id: 'clean', name: 'cover tracks', title: 'we were never here', code: `for stream in session.host.logs(since=ops.session_start, include_rotated=True):
    for entry in stream.entries():
        if mask.signature in entry or entry.source in chain.addresses:
            stream.replace(entry, with_entry=stream.forge_benign(entry))
    stream.rehash()
session.host.shell_history.clear()
firewall.restore(ruleset)
` },
        { id: 'root', name: 'root', title: 'the keys to everything', code: `root = session.escalate(method="kernel", fallback="sudo-cache", timeout_s=20)
assert root.uid == 0, "no root"
ops.persist(root, implant=None)
console.ok(f"root@{TARGET} in {ops.elapsed()}")
sys.exit(0)
` },
    ];
    const N = STAGES.length;

    // ------------------------------------------------------------------ syntax highlighting
    const TOKEN = /(#.*$)|(f?"(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?)|\b(\d[\d_.]*)\b|\b(from|import|as|def|async|await|for|in|if|elif|else|not|and|or|is|return|yield|while|with|assert|break|True|False|None|lambda)\b|([A-Za-z_]\w*)(?=\()|\b([A-Z][A-Z0-9_]{2,})\b/g;
    function highlight(line) {
        let out = '', last = 0;
        line.replace(TOKEN, (m, c, s, n, k, f, K, off) => {
            out += esc(line.slice(last, off));
            const cls = c ? 'c' : s ? 's' : n ? 'n' : k ? 'k' : f ? 'f' : 'K';
            out += `<span class="${cls}">${esc(m)}</span>`;
            last = off + m.length;
            return m;
        });
        return out + esc(line.slice(last));
    }

    // ------------------------------------------------------------------ program output
    // What each phase writes to ghost.log while it runs, one line at a time.
    const OUT = {
        relay: ['[*] building relay chain, 6 hops', '[*] hop 1 reykjavik up', '[*] hop 2 tallinn up', '[*] hop 3 osaka up',
            '[*] hop 4 santiago up', '[*] hop 5 nairobi up', '[*] hop 6 lisbon up', '[+] chain up :: exit lisbon'],
        recon: ['[*] passive sweep of 10.44.0.0/16, concurrency 64', '[*] 10.44.3.17    up  linux 6.1          gateway',
            '[*] 10.44.3.22    up  linux 6.1', '[*] 10.44.7.104   up  windows srv 2022', '[!] 10.44.9.200   honeypot signature, skipped',
            '[*] 10.44.11.8    up  freebsd 14.1', '[+] 27 live hosts, gateway 10.44.3.17'],
        ports: ['[*] half-open scan 1-16383 on 10.44.3.17, shuffled', '[*] 22/tcp    open  ssh       OpenSSH 9.6',
            '[*] 443/tcp   open  https     nginx 1.25', '[*] 3306/tcp  open  mysql     MariaDB 10.11',
            '[~] 6379/tcp  open  redis     Redis 7.2 (no auth)', '[*] 9200/tcp  open  elastic   Elasticsearch 8.13', '[+] 7 open, 16376 filtered'],
        wall: ['[*] vendor: Palisade NGFW 11.2', '[*] ruleset exported: 128 rules', '[~] rule 0042 patched',
            '[~] rule 0097 patched', '[~] rule 0113 patched', '[*] commit ok, restore on exit', '[+] tunnel up on :4443'],
        crack: ['[*] svc_backup, last login 211 days ago', '[*] 8 gpus leased, checkpoint every 15s',
            '[~] 38.9 GH/s :: 412,331,008,512 tried', '[~] 41.2 GH/s :: 1,207,912,448,000 tried', '[+] match after 14m 02s', '[+] session open as svc_backup'],
        cams: ['[*] 6 cameras on the facility bus', '[~] CAM-01 looping 90s', '[~] CAM-02 looping 90s', '[~] CAM-03 looping 90s',
            '[~] CAM-04 looping 90s', '[~] CAM-05 looping 90s', '[~] CAM-06 looping 90s', '[+] all feeds substituted'],
        doors: ['[*] 18 readers on access bus rs485-a', '[*] route: loading dock -> server room, 4 doors', '[~] D-B01 held open',
            '[~] D-B04 held open', '[~] D-B10 held open', '[~] D-SR1 held open', '[+] path clear :: 4 doors, 96s walk'],
        alarms: ['[*] panel model Sentrex 900, 9 zones armed', '[~] zone 3 bypassed', '[~] zone 4 bypassed', '[~] zone 7 bypassed',
            '[*] monitoring heartbeat replayed every 30s', '[+] alarms quiet'],
        decrypt: ['[*] orpheus.enc  AES-256-GCM  600,000 rounds', '[*] key derived from keyring "archive-master"',
            '[*] tag verified', '[+] 10 lines paged'],
        trace: ['[!] trace opened by target SOC', '[!] trace at hop 2/6', '[!] trace at hop 3/6, chain rotated', '[*] new exit: valletta',
            '[!] trace at hop 1/6', '[+] trace lost'],
        exfil: ['[*] dead drop ghost://relay-7, cover video', '[*] sent orpheus_budget.pdf        38 MB',
            '[*] sent board_minutes.db         912 MB', '[*] sent relay_sites.kml            6 MB', '[*] sent payroll_2026.db          1.5 GB',
            '[*] sent gardener_comms.mbox       2.2 GB', '[+] 4.7 GB at the drop, verified'],
        sat: ['[*] leased LEO relay KESTREL-9', '[*] slewing 41.2 deg', '[~] snr 38%', '[~] snr 71%', '[~] snr 97%',
            '[+] KESTREL-9 appended as exit'],
        clean: ['[*] 14 log streams since session start', '[~] auth.log    3 entries replaced', '[~] kern.log    2 entries replaced',
            '[~] egress.log  4 entries replaced', '[*] shell history cleared', '[+] ruleset restored, integrity green'],
        root: ['[*] escalating via kernel path', '[*] uid=0(root) gid=0(root) groups=0(root)', '[+] root@{HOST} in {ELAPSED}', '[*] exit 0'],
    };

    // Background chatter in the log while a phase runs.
    const CHATTER = [
        () => `keepalive seq=${randi(1000, 9999)} rtt=${randi(30, 190)}ms`,
        () => `relay hop ${randi(1, 6)} rotated circuit ${hex(6)}`,
        () => `mask jitter ${randi(120, 340)}ms`,
        () => `buffer ${randi(10, 90)}% (${randi(64, 4096)} KiB)`,
        () => `worker ${randi(0, 15)} idle -> busy`,
        () => `gc pause ${rand(0.4, 6).toFixed(1)}ms`,
        () => `checkpoint ${hex(8)} written`,
        () => `cover stream ${randi(2, 9)}.${randi(0, 9)} Mbit/s`,
    ];

    // ------------------------------------------------------------------ panel helpers
    const sp = (cls, s) => `<span class="${cls}">${esc(s)}</span>`;
    const kv = (k, v, cls) => sp('mut', k.padEnd(12)) + (cls ? sp(cls, v) : esc(v));
    const meter = (p, w = 24) => { const n = Math.round(clamp(p, 0, 1) * w); return sp('acc', '━'.repeat(n)) + sp('dim', '━'.repeat(w - n)); };
    const pct = (p) => String(Math.round(clamp(p, 0, 1) * 100)).padStart(3) + '%';
    const head = (p, rest) => `${meter(p)} ${pct(p)}   ${sp('mut', rest)}`;
    const SPARK = '▁▂▃▄▅▆▇█';
    const spark = (vals) => vals.map((v) => SPARK[Math.floor(clamp(v, 0, 99.9) / 100 * SPARK.length)]).join('');
    // A value that changes every `sec` seconds, like a tool refreshing its numbers.
    function ticker(sec, make) {
        let at = -1e9, v;
        return () => { if (time - at >= sec) { at = time; v = make(); } return v; };
    }
    const clock = (d) => d.toTimeString().slice(0, 8);
    const ASN = () => `AS${randi(64512, 65534)}`;

    // Each panel factory returns render(p) -> lines: p is how far the running phase has got (0..1).
    const PANELS = {
        standby(t) {
            const asn = ASN();
            return () => [
                kv('target', t.name, 'hi'), kv('host', t.host), kv('range', '10.44.0.0/16'), kv('asn', asn + ' (private)'),
                kv('toolkit', 'ghostwire 4.2'), kv('phases', `${N}`), '',
                sp('mut', run.started ? 'phase 1 is being written' : 'waiting for the operator'),
            ];
        },

        relay() {
            const CITIES = ['reykjavik', 'tallinn', 'osaka', 'santiago', 'nairobi', 'lisbon'];
            const hops = CITIES.map((c, i) => ({ c, asn: ASN(), rtt: randi(30, 190), th: (i + 1) / 8, id: hex(6) }));
            const bw = ticker(0.6, () => rand(8, 24));
            return (p) => {
                const up = hops.filter((h) => p >= h.th);
                const done = up.length === hops.length;
                return [
                    head(p, `hops ${up.length}/6  path rtt ${up.reduce((s, h) => s + h.rtt, 0)} ms`), '',
                    kv('mask', 'residential ttl, browser fingerprint'), kv('rotation', 'every 90 s'), kv('jitter', '120-340 ms'),
                    kv('cover', 'video stream'), kv('exit', done ? 'lisbon' : '-', done ? 'acc' : ''), kv('throughput', `${bw().toFixed(1)} Mbit/s`), '',
                    sp('mut', 'HOP  CITY        ASN       RTT     CIRCUIT  STATE'),
                    ...hops.map((h, i) => {
                        const on = p >= h.th;
                        const l = String(i + 1).padEnd(5) + h.c.padEnd(12) + h.asn.padEnd(10) + (on ? h.rtt + 'ms' : '-').padEnd(8) + h.id.padEnd(9) + (on ? 'up' : 'wait');
                        return on ? esc(l) : sp('dim', l);
                    }),
                ];
            };
        },

        recon() {
            const OS = ['linux 6.1', 'linux 5.15', 'windows srv 2022', 'freebsd 14.1', 'routeros 7.14'];
            const ROLE = ['web', 'db', 'files', 'print', 'mail', 'ci', '-'];
            const hosts = Array.from({ length: 16 }, (_, i) => ({
                addr: i === 0 ? '10.44.3.17' : `10.44.${randi(0, 12)}.${randi(2, 254)}`,
                os: i === 0 ? 'linux 6.1' : pick(OS), rtt: randi(3, 48), role: i === 0 ? 'gateway' : pick(ROLE),
                open: randi(1, 9), honey: i === 9, th: (i + 1) / 18,
            }));
            const pps = ticker(0.5, () => randi(800, 2400));
            return (p) => {
                const seen = hosts.filter((h) => p >= h.th);
                return [
                    head(p, `live ${Math.round(p * 27)}  skipped ${p >= hosts[9].th ? 1 : 0}`), '',
                    kv('range', '10.44.0.0/16 (65,536 addresses)'), kv('method', 'passive, concurrency 64'),
                    kv('rate', `${p < 1 ? pps() : 0} pkt/s`), kv('gateway', p >= hosts[0].th ? '10.44.3.17' : '-', 'hi'), '',
                    sp('mut', 'ADDR            STATE   RTT    OS                ROLE      OPEN'),
                    ...seen.map((h) => {
                        const l = h.addr.padEnd(16) + (h.honey ? 'skip' : 'up').padEnd(8) + `${h.rtt}ms`.padEnd(7) + h.os.padEnd(18) +
                            (h.honey ? 'honeypot' : h.role).padEnd(10) + (h.honey ? '-' : h.open);
                        return h.honey ? sp('bad', l) : h.role === 'gateway' ? sp('hi', l) : esc(l);
                    }),
                ];
            };
        },

        ports() {
            const OPEN = [[22, 'ssh', 'OpenSSH 9.6'], [80, 'http', 'nginx 1.25'], [443, 'https', 'nginx 1.25'], [3306, 'mysql', 'MariaDB 10.11'],
                [6379, 'redis', 'Redis 7.2 (no auth)'], [8080, 'http-alt', 'Jetty 12'], [9200, 'elastic', 'Elasticsearch 8.13']];
            const MAX = 16383;
            const th = OPEN.map(() => rand(0.05, 0.95));
            const pps = ticker(0.5, () => randi(140, 260));
            return (p) => {
                const probes = Math.round(p * MAX);
                const open = OPEN.filter((_, i) => p >= th[i]);
                const rate = p < 1 ? pps() : 0;
                return [
                    head(p, `probes ${probes}/${MAX}  open ${open.length}  filtered ${Math.max(0, probes - open.length)}`), '',
                    kv('host', '10.44.3.17 (gateway)'), kv('profile', 'half-open, shuffled order'), kv('rate', `${rate} probes/s`),
                    kv('eta', p < 1 ? `${Math.ceil((MAX - probes) / 220)}s` : 'done'), '',
                    sp('mut', 'PORT       STATE   SERVICE    VERSION'),
                    ...open.map(([port, svc, ver]) => {
                        const l = `${port}/tcp`.padEnd(11) + 'open'.padEnd(8) + svc.padEnd(11) + ver;
                        return svc === 'redis' ? sp('warn', l) : esc(l);
                    }),
                ];
            };
        },

        wall() {
            const IDX = [12, 18, 27, 42, 55, 61, 77, 89, 97, 104, 113, 120];
            const HIT = [42, 97, 113];
            const th = [rand(0.1, 0.3), rand(0.4, 0.6), rand(0.7, 0.9)];
            const rules = IDX.map((idx) => {
                const hit = HIT.indexOf(idx);
                return {
                    idx, hit, act: hit >= 0 ? 'DROP' : pick(['ACCEPT', 'ACCEPT', 'DROP', 'LOG']),
                    src: hit >= 0 ? 'ext:any' : pick(['10.44.0.0/16', 'ext:any', 'vpn:*', 'any']),
                    dst: pick(['gw:22', 'gw:443', 'dmz:*', 'core:*', 'gw:4443']), hits: randi(0, 90000),
                };
            });
            return (p) => {
                const patched = th.filter((t) => p >= t).length;
                return [
                    head(p, `patched ${patched}/3  tunnel ${p >= 1 ? 'up :4443' : 'down'}`), '',
                    kv('vendor', 'Palisade NGFW 11.2'), kv('ruleset', '128 rules, 3 match the mask'), kv('commit', p >= 0.95 ? 'applied, restore on exit' : 'staged'),
                    kv('tunnel', p >= 1 ? ':4443 keepalive 20s' : '-', p >= 1 ? 'acc' : ''), '',
                    sp('mut', 'IDX    ACTION   SRC             DST       HITS    STATE'),
                    ...rules.map((r) => {
                        const done = r.hit >= 0 && p >= th[r.hit];
                        const l = String(r.idx).padStart(4, '0').padEnd(7) + (done ? 'ALLOW' : r.act).padEnd(9) + r.src.padEnd(16) + r.dst.padEnd(10) +
                            String(r.hits).padEnd(8) + (done ? 'patched' : r.hit >= 0 ? 'match' : '-');
                        return done ? sp('warn', l) : r.hit >= 0 ? sp('hi', l) : esc(l);
                    }),
                ];
            };
        },

        crack() {
            const gpus = ticker(0.8, () => Array.from({ length: 8 }, () => ({ util: randi(94, 100), temp: randi(71, 83), rate: rand(4.6, 5.4), fan: randi(60, 90) })));
            return (p) => {
                const live = p < 1;
                const gs = gpus();
                const rate = live ? gs.reduce((s, x) => s + x.rate, 0) : 0;
                return [
                    head(p, live ? `eta ${Math.ceil((1 - p) * 840)}s` : 'match'), '',
                    kv('account', 'svc_backup', 'hi') + sp('mut', '   last login 211 days ago'),
                    kv('wordlists', 'leaks.txt + seasons.rules'),
                    kv('rate', `${rate.toFixed(1)} GH/s`),
                    kv('tried', Math.floor(p * 1207912448000).toLocaleString('en-US')),
                    kv('checkpoint', `every 15 s, last ${hex(8)}`),
                    kv('status', live ? 'running' : 'match, session open', live ? 'warn' : 'acc'), '',
                    sp('mut', 'GPU  UTIL  TEMP  FAN   RATE'),
                    ...gs.map((x, i) => esc(String(i).padEnd(5) + `${live ? x.util : 0}%`.padEnd(6) + `${live ? x.temp : 41}C`.padEnd(6) +
                        `${live ? x.fan : 30}%`.padEnd(6) + `${live ? x.rate.toFixed(2) : '0.00'} GH/s`)),
                ];
            };
        },

        cams() {
            const ZONES = ['lobby', 'corridor B', 'server room', 'loading dock', 'stairwell 2', 'archive'];
            const cams = ZONES.map((z, i) => ({ id: `CAM-0${i + 1}`, z, th: (i + 1) / 7, feed: `${pick(['1080p', '1080p', '720p'])} ${pick([15, 25, 30])}fps`, kbps: randi(1800, 6400) }));
            return (p) => {
                const k = cams.filter((c) => p >= c.th).length;
                return [
                    head(p, `looped ${k}/6`), '',
                    kv('recorder', 'NVR-2, 14 days retention'), kv('bus', 'facility vlan 30'), kv('loop', '90 s, crossfade 0.4 s, live timestamp'),
                    kv('guards', k === 6 ? 'watching reruns' : 'watching', k === 6 ? 'acc' : ''), '',
                    sp('mut', 'CAM     ZONE           FEED          KBPS   SOURCE'),
                    ...cams.map((c) => {
                        const looped = p >= c.th;
                        const l = c.id.padEnd(8) + c.z.padEnd(15) + c.feed.padEnd(14) + String(c.kbps).padEnd(7) + (looped ? 'loop 90s' : 'live');
                        return looped ? sp('acc', l) : esc(l);
                    }),
                ];
            };
        },

        doors() {
            const D = [['D-B01', 'loading dock', true], ['D-B02', 'corridor B', false], ['D-B04', 'corridor B', true], ['D-B07', 'stores', false],
                ['D-B10', 'stairwell 2', true], ['D-L01', 'lobby', false], ['D-SR1', 'server room', true], ['D-SR2', 'server room', false]];
            const onPath = D.filter((d) => d[2]);
            return (p) => {
                const open = onPath.filter((_, i) => p >= (i + 1) / (onPath.length + 1)).map((d) => d[0]);
                return [
                    head(p, `held open ${open.length}/${onPath.length}`), '',
                    kv('bus', 'rs485-a, 18 readers'), kv('route', 'loading dock -> server room'), kv('avoid', 'lobby'),
                    kv('walk', open.length === onPath.length ? '96 s' : '-', open.length === onPath.length ? 'acc' : ''), '',
                    sp('mut', 'DOOR    ZONE           READER     ON PATH  STATE'),
                    ...D.map(([id, z, path]) => {
                        const held = open.includes(id);
                        const l = id.padEnd(8) + z.padEnd(15) + `r-${id.slice(2).toLowerCase()}`.padEnd(11) + (path ? 'yes' : '-').padEnd(9) +
                            (held ? 'held open 240s' : 'locked');
                        return held ? sp('warn', l) : path ? sp('hi', l) : esc(l);
                    }),
                ];
            };
        },

        alarms() {
            const Z = [[1, 'perimeter fence', false], [2, 'lobby', false], [3, 'loading dock', true], [4, 'corridor B', true], [5, 'offices', false],
                [6, 'roof hatch', false], [7, 'server room', true], [8, 'archive', false], [9, 'car park', false]];
            const hits = Z.filter((z) => z[2]);
            return (p) => {
                const by = hits.filter((_, i) => p >= (i + 1) / (hits.length + 2)).map((z) => z[0]);
                return [
                    head(p, `bypassed ${by.length}/3  siren ${p >= 1 ? 'silent' : 'armed'}`), '',
                    kv('panel', 'Sentrex 900, firmware 4.1'), kv('zones', '9 armed'), kv('bypass', '600 s, "sensor maintenance"'),
                    kv('monitoring', p >= 0.85 ? 'heartbeat replayed /30 s' : 'live', p >= 0.85 ? 'acc' : ''), '',
                    sp('mut', 'ZONE  NAME             SENSORS  ON PATH  STATE'),
                    ...Z.map(([n, name, path]) => {
                        const b = by.includes(n);
                        const l = String(n).padEnd(6) + name.padEnd(17) + String((n * 7) % 5 + 2).padEnd(9) + (path ? 'yes' : '-').padEnd(9) + (b ? 'bypassed' : 'armed');
                        return b ? sp('warn', l) : path ? sp('hi', l) : esc(l);
                    }),
                ];
            };
        },

        decrypt() {
            const LINES = ['ORPHEUS // EYES ONLY', '', 'phase 3 budget ........ 41.2M', 'launch window ......... Q3, new moon',
                'relay sites ........... 7 active, 2 dark', 'board vote ............ 6-1 in favour', 'backup keys ........... cold storage B4',
                'contact ............... "the gardener"', 'cover story ........... routine maintenance', 'status ................ GREENLIT'];
            const enc = LINES.map((l) => (l ? hex(l.length).replace(/(.{4})/g, '$1 ').slice(0, l.length) : ''));
            return (p) => [
                kv('file', '/srv/archive/orpheus.enc'), kv('cipher', 'AES-256-GCM'), kv('kdf', '600,000 rounds'),
                kv('tag', p >= 0.2 ? 'verified' : 'pending', p >= 0.2 ? 'acc' : ''), kv('progress', '') + meter(p) + ' ' + pct(p), '',
                ...LINES.map((l, r) => {
                    const ok = p >= (r + 1) / (LINES.length + 1);
                    return !ok ? sp('dim', enc[r]) : r === 0 || r === LINES.length - 1 ? sp('hi', l) : esc(l);
                }),
            ];
        },

        trace() {
            const NODES = ['you', 'reykjavik', 'tallinn', 'osaka', 'santiago', 'nairobi', 'lisbon', 'target'];
            return (p) => {
                // the trace walks back toward you, the chain rotates, and it falls back until it is lost
                const depth = p < 0.55 ? Math.floor((p / 0.55) * 4) + 1 : Math.max(0, 4 - Math.floor(((p - 0.55) / 0.45) * 5));
                const lost = p >= 1;
                const path = NODES.map((n, i) => {
                    const traced = !lost && i >= NODES.length - 1 - depth && i < NODES.length - 1;
                    const name = p >= 0.55 && i === 6 ? 'valletta' : n;
                    return i === 0 ? sp('hi', name) : i === NODES.length - 1 ? sp('mut', name) : traced ? sp('bad', name) : esc(name);
                }).join(sp('dim', ' ── '));
                return [
                    head(p, lost ? 'trace lost' : `trace depth ${depth}/6`), '',
                    kv('opened by', 'target SOC, sensitivity high'), kv('poll', '250 ms'),
                    kv('rotations', p >= 0.55 ? '1' : '0'), kv('exit', p >= 0.55 ? 'valletta' : 'lisbon'),
                    kv('state', lost ? 'lost' : depth >= 3 ? 'closing in' : 'following', lost ? 'acc' : depth >= 3 ? 'bad' : 'warn'), '',
                    path, '',
                    sp('mut', 'HOP  DEPTH  STATUS'),
                    ...[1, 2, 3, 4, 5, 6].map((h) => {
                        const reached = !lost && h <= depth;
                        const l = String(h).padEnd(5) + (reached ? 'traced' : '-').padEnd(7) + (reached ? 'exposed' : 'dark');
                        return reached ? sp('bad', l) : esc(l);
                    }),
                ];
            };
        },

        exfil() {
            const FILES = [['orpheus_budget.pdf', 38], ['board_minutes.db', 912], ['relay_sites.kml', 6], ['master.key', 1],
                ['payroll_2026.db', 1480], ['launch_plan_v9.pdf', 64], ['gardener_comms.mbox', 2210]];
            const total = FILES.reduce((s, f) => s + f[1], 0);
            const size = (mb) => (mb >= 1000 ? (mb / 1000).toFixed(1) + ' GB' : mb + ' MB');
            const rate = ticker(0.7, () => rand(180, 420));
            return (p) => {
                const sent = p * total;
                const r = p < 1 ? rate() : 0;
                const out = [
                    head(p, `${(sent / 1000).toFixed(2)} / ${(total / 1000).toFixed(1)} GB`), '',
                    kv('drop', 'ghost://relay-7'), kv('cover', 'video stream, cap 400 Mbit/s'), kv('rate', `${r.toFixed(0)} MB/s`),
                    kv('eta', p < 1 ? `${Math.ceil((total - sent) / Math.max(1, r))}s` : 'done, verified', p < 1 ? '' : 'acc'), '',
                    sp('mut', 'FILE                    SIZE'),
                ];
                let cum = 0;
                for (const [name, mb] of FILES) {
                    const fp = clamp((sent - cum) / mb, 0, 1);
                    cum += mb;
                    const l = name.padEnd(22) + size(mb).padStart(8) + '  ';
                    out.push((fp > 0 ? esc(l) : sp('dim', l)) + meter(fp, 16) + ' ' + sp(fp >= 1 ? 'acc' : 'mut', pct(fp)));
                }
                return out;
            };
        },

        sat() {
            const now = Date.now();
            const passes = [0, 94, 188].map((m, i) => {
                const aos = new Date(now + (m - 6) * 60000), los = new Date(aos.getTime() + randi(8, 12) * 60000);
                return `${('#' + (4411 + i)).padEnd(7)}${clock(aos).padEnd(10)}${clock(los).padEnd(10)}${randi(38, 71)}°`;
            });
            return (p) => {
                const e = ease(p);
                const snr = p * 0.97;
                return [
                    head(p, `snr ${Math.round(snr * 100)}%`), '',
                    kv('relay', 'KESTREL-9', 'hi') + sp('mut', '   LEO, leased'),
                    kv('azimuth', lerp(212.4, 253.6, e).toFixed(1) + '°'),
                    kv('elevation', lerp(12, 53.2, e).toFixed(1) + '°'),
                    kv('snr', '') + meter(snr) + ' ' + pct(snr),
                    kv('latency', `${Math.round(lerp(610, 38, e) + Math.sin(time * 3) * 4)} ms`),
                    kv('exit', p >= 1 ? 'KESTREL-9' : 'valletta', p >= 1 ? 'acc' : ''), '',
                    sp('mut', 'PASS   AOS       LOS       MAX EL'),
                    ...passes.map((l, i) => (i === 0 ? sp('hi', l) : esc(l))),
                ];
            };
        },

        clean() {
            const STREAMS = [['auth.log', 3], ['kern.log', 2], ['egress.log', 4], ['nginx/access.log', 0], ['syslog', 0], ['audit.log', 0]]
                .map(([n, k]) => ({ n, k, total: randi(400, 9000) }));
            const DIFF = [['sshd[2241]: Accepted login for svc_backup', 'cron[812]: (root) CMD (logrotate)'],
                ['kernel: nf_tables: rule 42 replaced', 'kernel: eth0: link up'],
                ['egress: 4.7 GB to relay-7', 'ntpd[455]: clock synced'],
                ['facility: D-SR1 held open', 'systemd[1]: Started session cleanup.']];
            return (p) => {
                const q = clamp(p * 1.1, 0, 1);
                const out = [
                    head(p, `replaced ${Math.round(q * 9)}/9`), '',
                    kv('streams', '14 since session start'), kv('history', p >= 0.9 ? 'cleared' : 'kept'), kv('ruleset', p >= 1 ? 'restored' : 'patched', p >= 1 ? 'acc' : ''), '',
                    sp('mut', 'STREAM              ENTRIES  REPLACED'),
                ];
                for (const s of STREAMS) {
                    const r = Math.round(q * s.k);
                    const l = s.n.padEnd(20) + String(s.total).padStart(7) + String(r).padStart(10);
                    out.push(r ? sp('warn', l) : esc(l));
                }
                out.push('');
                for (const [a, b] of DIFF.slice(0, Math.floor(p * DIFF.length + 1e-6))) out.push(sp('bad', '- ' + a), sp('mut', '+ ' + b));
                return out;
            };
        },

        root(t) {
            const T = [['hi', '$ id'], ['', 'uid=1003(svc_backup) gid=1003(svc_backup) groups=1003(svc_backup),34(backup)'],
                ['hi', '$ ghost escalate --kernel'], ['mut', '[*] kernel 6.1.0-18, path ok'], ['mut', '[*] spawning shell'],
                ['hi', '# id'], ['acc', 'uid=0(root) gid=0(root) groups=0(root)'],
                ['hi', '# hostname -f'], ['', t.host],
                ['hi', '# uptime'], ['', ` ${clock(new Date())} up 211 days,  2 users,  load average: 0.12, 0.09, 0.08`],
                ['hi', '# df -h /srv'], ['', 'Filesystem      Size  Used Avail Use% Mounted on'], ['', '/dev/nvme1n1    3.6T  2.9T  0.7T  81% /srv']];
            return (p) => {
                const out = T.slice(0, Math.ceil(p * T.length)).map(([c, l]) => (c ? sp(c, l) : esc(l)));
                if (p >= 1) out.push(sp('hi', '# ') + '<span class="caret"></span>');
                return out;
            };
        },
    };

    // ------------------------------------------------------------------ state
    const codeEl = $('code');
    const scrollEl = $('code-scroll');
    const sink = $('sink');
    const feedEl = $('feed');
    const listEl = $('checklist');
    const panelEl = $('panel');
    const metaEl = $('phase-meta');
    const overlay = $('overlay');

    let run = null;
    let cpk = 14;
    let lineEl = null, lineText = '', readyEl = null;
    let logN = 0;
    const keyTimes = [];
    let time = 0;
    let targetIdx = randi(0, TARGETS.length - 1);

    // A run: write phase 1, press Enter, it runs while you write phase 2, and so on.
    // state: idle -> typing -> ready (written, waiting for Enter) -> typing ... -> written (all phases sent) -> done
    function newRun() {
        targetIdx = (targetIdx + 1) % TARGETS.length;
        const target = TARGETS[targetIdx];
        run = {
            target, typeIdx: 0, pos: 0, keys: 0, chars: 0, started: 0, state: 'idle', autofill: false,
            texts: STAGES.map((s) => s.code.replace('{HOST}', target.host)),
            exec: null, lastExec: null, shown: -1, panel: PANELS.standby(target), panelP: 0, done: [], typedAt: [],
            cpuHist: Array(18).fill(2), chatterAt: 0,
        };
        $('t-name').textContent = target.name;
        $('t-host').textContent = target.host;
        codeEl.innerHTML = '';
        lineEl = null;
        readyEl = null;
        newLine();
        renderCur();
        feedEl.innerHTML = '';
        logN = 0;
        log('info', 'ghost', `session opened against ${target.host}`);
        refreshUi();
        renderPanel();
    }

    const LEVEL = { info: 'INFO', ok: ' OK ', warn: 'WARN', bad: 'ALRT', cmd: ' CMD', dbg: 'DBUG' };
    function log(level, src, text) {
        if (!text) return;
        const li = document.createElement('li');
        li.className = level;
        const cell = (cls, t) => { const s = document.createElement('span'); s.className = cls; s.textContent = t; return s; };
        li.append(cell('ts', clock(new Date())), cell('lv', LEVEL[level]), cell('src', src), cell('msg', text));
        feedEl.appendChild(li);
        while (feedEl.children.length > 120) feedEl.removeChild(feedEl.firstChild);
        feedEl.scrollTop = feedEl.scrollHeight;
        $('log-count').textContent = `${++logN} lines`;
    }
    // "[+] text" -> ['ok', 'text']
    function parseOut(l) {
        const m = /^\[(.)\]\s*/.exec(l);
        if (!m) return ['info', l];
        return [{ '+': 'ok', '!': 'bad', '~': 'warn', '*': 'info' }[m[1]] || 'info', l.slice(m[0].length)];
    }

    function refreshUi() {
        const ex = run.exec;
        const idx = ex ? ex.idx : run.shown;
        const st = STAGES[Math.max(0, idx)];
        $('stage-num').textContent = idx < 0 ? 'standby' : `phase ${idx + 1}/${N}`;
        $('stage-name').textContent = idx < 0 ? '' : st.name;
        $('stage-title').textContent = idx < 0 ? '' : st.title;
        listEl.innerHTML = STAGES.map((s, k) => {
            const cls = run.done[k] ? 'done' : ex && ex.idx === k ? 'run' : k === run.typeIdx && run.started ? 'cur' : '';
            const mk = { done: '[x]', run: '[>]', cur: run.state === 'ready' ? '[!]' : '[~]', '': '[ ]' }[cls];
            const t = run.typedAt[k] != null ? fmtTime(run.typedAt[k]) : '';
            return `<li class="${cls}"><span class="mk">${mk}</span><span>${esc(s.name)}</span><span class="t">${t}</span></li>`;
        }).join('');
        const status = run.state === 'done' ? 'done' : ex ? 'running' : run.state === 'ready' ? 'ready' : run.started ? 'typing' : 'idle';
        $('status').textContent = status;
        $('status').className = 'st-' + status;
    }

    // ------------------------------------------------------------------ panels
    const procStats = ticker(0.5, () => {
        const busy = !!run.exec;
        const cpu = busy ? randi(42, 97) : randi(0, 4);
        run.cpuHist.push(cpu);
        run.cpuHist.shift();
        return { cpu, mem: busy ? randi(380, 520) : randi(120, 140), thr: busy ? randi(12, 24) : 3, rx: busy ? rand(4, 30) : 0, tx: busy ? rand(1, 9) : 0 };
    });
    function procHeader() {
        const e = run.exec || run.lastExec;
        if (!e) return [];
        const s = procStats();
        const secs = ((run.exec ? performance.now() : e.end) - e.t0) / 1000;
        const el = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${(secs % 60).toFixed(1).padStart(4, '0')}`;
        return [
            sp('mut', 'PID ') + sp('hi', e.pid) + '  ' + esc(`ghost run breach.ghost --phase ${e.idx + 1}`) + '   ' + sp('mut', 'elapsed ') + el + '   ' +
                (run.exec ? sp('warn', 'running') : sp('acc', 'exit 0')),
            sp('mut', 'cpu ') + sp('acc', spark(run.cpuHist)) + ` ${String(s.cpu).padStart(2)}%   ` + sp('mut', 'mem ') + `${s.mem}M   ` +
                sp('mut', 'thr ') + `${s.thr}   ` + sp('mut', 'rx ') + `${s.rx.toFixed(1)} MB/s   ` + sp('mut', 'tx ') + `${s.tx.toFixed(1)} MB/s`,
            sp('dim', '─'.repeat(72)),
        ];
    }
    function renderPanel() {
        panelEl.innerHTML = [...procHeader(), ...run.panel(run.panelP)].join('\n');
        const secs = run.started ? (performance.now() - run.started) / 1000 : 0;
        const written = run.texts.slice(0, run.typeIdx).join('').length + run.pos;
        const all = run.texts.join('').length;
        metaEl.textContent = [
            `session   ${fmtTime(secs * 1000)}`,
            `keys      ${run.keys.toLocaleString('en-US')}`,
            `chars     ${written.toLocaleString('en-US')} / ${all.toLocaleString('en-US')}`,
            `lines     ${codeEl.children.length}`,
            `phases    ${run.done.filter(Boolean).length}/${N}`,
            `exit      ${run.done[11] ? 'KESTREL-9' : run.done[9] ? 'valletta' : run.done[0] ? 'lisbon' : '-'}`,
        ].join('\n');
    }

    // ------------------------------------------------------------------ typing
    function newLine() {
        if (lineEl) {
            lineEl.classList.remove('cur');
            lineEl.innerHTML = highlight(lineText);
        }
        lineEl = document.createElement('div');
        lineEl.className = 'line cur';
        lineText = '';
        codeEl.insertBefore(lineEl, readyEl);
        while (codeEl.children.length > 900) codeEl.removeChild(codeEl.firstChild);
    }

    // The current line, with the rest of it suggested ahead of the caret.
    function renderCur() {
        let ghost = '';
        if (run.state !== 'ready' && run.typeIdx < N) {
            const text = run.texts[run.typeIdx];
            const nl = text.indexOf('\n', run.pos);
            ghost = text.slice(run.pos, nl < 0 ? text.length : nl);
        }
        lineEl.innerHTML = highlight(lineText) + '<span class="caret"></span>' + (ghost ? `<span class="ghost">${esc(ghost)}</span>` : '');
    }

    // One key writes at least `n` characters, then finishes the word or name it is in, like accepting an autocomplete.
    function type(n, auto) {
        if (!run || !overlay.hidden || run.typeIdx >= N) return;
        if (run.state === 'ready') { if (!auto) flashReady(); return; }
        if (!run.started) {
            run.started = performance.now();
            run.state = 'typing';
            $('hint').classList.add('gone');
            refreshUi();
        }
        if (!auto) {
            run.keys++;
            keyTimes.push(performance.now());
        }
        const text = run.texts[run.typeIdx];
        const put = () => {
            const ch = text[run.pos++];
            run.chars++;
            if (ch === '\n') newLine(); else lineText += ch;
        };
        for (let i = 0; i < n && run.pos < text.length; i++) put();
        for (let i = 0; i < 40 && run.pos < text.length && /[\w.]/.test(text[run.pos]) && /[\w.]/.test(text[run.pos - 1]); i++) put();
        while (run.pos < text.length && text[run.pos] === ' ' && lineText.trim() === '') put();
        if (run.pos >= text.length) {
            if (run.autofill) { renderCur(); runPhase(); return; }
            run.state = 'ready';
            readyEl = document.createElement('div');
            readyEl.className = 'line ready';
            readyEl.textContent = `── ${STAGES[run.typeIdx].name} written · press Enter to run phase ${run.typeIdx + 1} ──`;
            codeEl.appendChild(readyEl);
            refreshUi();
        }
        renderCur();
        scrollEl.scrollTop = scrollEl.scrollHeight;
    }

    function flashReady() {
        if (!readyEl) return;
        readyEl.classList.remove('flash');
        void readyEl.offsetWidth; // restart the animation
        readyEl.classList.add('flash');
    }

    // Enter: run the written phase. If it is not written yet, the rest writes itself in a quick burst and then runs.
    function onEnter() {
        if (!run || !overlay.hidden) return;
        if (run.typeIdx < N) {
            if (run.state === 'ready') runPhase();
            else run.autofill = true;
        } else if (run.exec) finishExec();
    }

    function runPhase() {
        const idx = run.typeIdx;
        if (readyEl) { readyEl.remove(); readyEl = null; }
        run.typedAt[idx] = performance.now() - run.started;
        run.typeIdx++;
        run.pos = 0;
        run.autofill = false;
        if (run.typeIdx < N) {
            run.state = 'typing';
            newLine();
            renderCur();
        } else {
            run.state = 'written';
            lineEl.innerHTML = '';
        }
        startExec(idx);
        scrollEl.scrollTop = scrollEl.scrollHeight;
    }

    function startExec(idx) {
        if (run.exec) finishExec();
        const st = STAGES[idx];
        const elapsed = fmtTime(performance.now() - run.started);
        const lines = OUT[st.id].map((l) => l.replace('{HOST}', run.target.host).replace('{ELAPSED}', elapsed));
        log('cmd', 'shell', `$ ghost run breach.ghost --phase ${idx + 1}`);
        run.exec = { idx, p: 0, speed: 1, lines, printed: 0, dur: Math.max(5, lines.length * 0.9), t0: performance.now(), pid: String(randi(20000, 60000)) };
        run.panel = PANELS[st.id](run.target);
        run.panelP = 0;
        run.shown = idx;
        refreshUi();
        renderPanel();
    }

    // Progress is uneven on purpose: real tools stall, then rush.
    function updateExec(dt) {
        const ex = run.exec;
        ex.speed = clamp(ex.speed + rand(-2.5, 2.5) * dt * 3, 0.15, 2);
        ex.p = Math.min(1, ex.p + (dt / ex.dur) * ex.speed);
        const src = 'ghost.' + STAGES[ex.idx].id;
        while (ex.printed < ex.lines.length && ex.p >= ex.printed / ex.lines.length) {
            const [lv, msg] = parseOut(ex.lines[ex.printed++]);
            log(lv, src, msg);
        }
        if (time >= run.chatterAt) {
            run.chatterAt = time + rand(0.25, 0.8);
            log('dbg', pick(['ghost.net', 'ghost.mask', 'ghost.io', 'ghost.sched']), pick(CHATTER)());
        }
        run.panelP = ex.p;
        if (ex.p >= 1) finishExec();
    }

    function finishExec() {
        const ex = run.exec;
        const src = 'ghost.' + STAGES[ex.idx].id;
        while (ex.printed < ex.lines.length) { const [lv, msg] = parseOut(ex.lines[ex.printed++]); log(lv, src, msg); }
        ex.end = performance.now();
        run.exec = null;
        run.lastExec = ex;
        run.panelP = 1;
        run.done[ex.idx] = true;
        renderPanel();
        if (ex.idx === N - 1) {
            run.state = 'done';
            setTimeout(granted, 900);
        }
        refreshUi();
    }

    function fmtTime(ms) {
        const s = Math.round(ms / 1000);
        return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    }

    function granted() {
        const took = performance.now() - run.started;
        showOverlay(false, 'ACCESS GRANTED',
            `${run.target.name} is yours.\n${fmtTime(took)} · ${run.keys.toLocaleString('en-US')} keystrokes · ${N} phases`,
            'Next target', newRun);
    }

    let overlayAction = null;
    function showOverlay(bad, title, text, btn, action) {
        $('ov-box').classList.toggle('bad', bad);
        $('ov-title').textContent = title;
        $('ov-text').textContent = text;
        $('ov-btn').textContent = btn + ' (Enter)';
        overlayAction = action;
        overlay.hidden = false;
    }
    function closeOverlay() {
        overlay.hidden = true;
        const a = overlayAction;
        overlayAction = null;
        if (a) a();
    }
    $('ov-btn').addEventListener('click', closeOverlay);

    // Alt ×3 and Caps Lock ×3 are the classic shortcuts for the big messages.
    const combo = { key: '', n: 0, at: 0 };
    function comboKey(k) {
        const now = performance.now();
        if (combo.key === k && now - combo.at < 1200) combo.n++; else { combo.key = k; combo.n = 1; }
        combo.at = now;
        if (combo.n < 3) return;
        combo.n = 0;
        if (k === 'Alt') showOverlay(false, 'ACCESS GRANTED', 'Welcome back, operator.', 'Carry on', null);
        else showOverlay(true, 'ACCESS DENIED', 'Credentials rejected. This attempt has been logged.', 'Carry on', null);
    }

    window.addEventListener('keydown', (e) => {
        if (e.key === 'Alt' || e.key === 'CapsLock') { e.preventDefault(); comboKey(e.key); return; }
        if (!overlay.hidden) {
            if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); closeOverlay(); }
            return;
        }
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const tag = e.target.tagName;
        if (tag === 'SELECT') return;
        if ((tag === 'BUTTON' || tag === 'A') && (e.key === 'Enter' || e.key === ' ')) return;
        if (e.key === 'Tab' || e.key === 'Escape' || (e.key.startsWith('F') && e.key.length > 1)) return;
        if (e.key === 'Unidentified' || e.keyCode === 229) return; // phone keyboards: handled by the input event
        if (e.key === 'Enter') { e.preventDefault(); onEnter(); }
        else if (e.key.length === 1 || e.key === 'Backspace') { e.preventDefault(); type(cpk); }
    });
    sink.addEventListener('input', (e) => {
        const data = e.data || '';
        const enter = e.inputType === 'insertLineBreak' || data.includes('\n');
        sink.value = '';
        if (!overlay.hidden) return;
        if (enter) { onEnter(); return; }
        for (let i = 0; i < Math.min(Math.max(1, data.length), 4); i++) type(cpk);
    });
    // Tapping the code types too, so a phone works without opening the keyboard; tapping the ready line runs the phase.
    scrollEl.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse') { sink.focus({ preventScroll: true }); if (readyEl && readyEl.contains(e.target)) onEnter(); return; }
        if (run.state === 'ready') onEnter(); else type(cpk);
    });
    $('btn-kbd').addEventListener('click', () => { sink.focus({ preventScroll: true }); });
    $('cpk').addEventListener('change', (e) => { cpk = Number(e.target.value); e.target.blur(); });
    const fsOK = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
    if (!fsOK) document.documentElement.classList.add('no-fullscreen');
    $('btn-full').addEventListener('click', (e) => {
        const r = document.documentElement;
        if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        else (r.requestFullscreen || r.webkitRequestFullscreen).call(r);
        e.currentTarget.blur();
    });
    document.addEventListener('gesturestart', (e) => e.preventDefault());

    // ------------------------------------------------------------------ loop
    let last = performance.now();
    let panelNext = 0, uiNext = 0;
    function frame(now) {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        time += dt;
        if (run.autofill && run.typeIdx < N) {
            const left = run.texts[run.typeIdx].length - run.pos;
            type(Math.max(12, Math.ceil(left / 10)), true);
        }
        if (run.exec) updateExec(dt);

        panelNext -= dt;
        if (panelNext <= 0) { panelNext = 1 / 12; renderPanel(); }

        uiNext -= dt;
        if (uiNext <= 0) {
            uiNext = 0.1;
            while (keyTimes.length && keyTimes[0] < now - 2000) keyTimes.shift();
            $('kps').textContent = (keyTimes.length / 2).toFixed(0);
            $('stage-pct').textContent = run.exec ? `running ${pct(run.exec.p).trim()}` : run.shown >= 0 ? 'exit 0' : '';
            $('type-pct').textContent = run.typeIdx >= N ? 'all phases sent'
                : run.state === 'ready' ? `phase ${run.typeIdx + 1}/${N} · ready, press Enter`
                : `phase ${run.typeIdx + 1}/${N} · ${pct(run.pos / run.texts[run.typeIdx].length).trim()}`;
        }
        requestAnimationFrame(frame);
    }

    newRun();
    if (!window.matchMedia('(pointer: coarse)').matches) sink.focus({ preventScroll: true });
    requestAnimationFrame(frame);
})();

CSC.topic({
  id: "storage", n: 5, title: "Disk storage and RAID", short: "Disk and RAID",
  source: "Problem set Part II, items 21 to 26, Chapter 5 slides, and references",
  intro: "How a hard disk finds and reads data, and how several disks work together as one array. The exam asks for exact definitions (seek, rotational delay, access time) and for the minimum drives, capacity and failure limit of each RAID level.",
  sections: [
    { id: "disk-parts", title: "Inside a hard disk", html: `
<p>A <mark class="s" data-why="The device this part describes.">hard disk drive (HDD)</mark> is <mark class="p" data-why="The class of memory a disk belongs to. Main memory is the primary one.">secondary (external) memory</mark>. It <mark class="p" data-why="What a disk does that RAM cannot.">keeps data when the power is off</mark>, because bits are stored as magnetic patterns. It is much larger and cheaper per byte than RAM, and much slower.</p>
<div class="scroll"><table>
<tr><th>Part</th><th>What it is</th></tr>
<tr><td>Platter</td><td>A round, hard plate with a magnetic coating. A drive has one or more.</td></tr>
<tr><td>Surface</td><td>One side of a platter. Each platter has <mark class="n" data-why="Top and bottom. This is why 4 platters give 8 surfaces.">2</mark> surfaces.</td></tr>
<tr><td>Spindle</td><td>The motor axis that holds all platters and turns them together at a fixed speed, given in RPM (turns per minute).</td></tr>
<tr><td><mark class="s" data-why="Part 1 of the usual question: track, sector or cylinder.">Track</mark></td><td>One <mark class="p" data-why="The shape of a track: one ring, on one surface.">circle</mark> of data on one surface.</td></tr>
<tr><td><mark class="s" data-why="Part 2: a piece of a track.">Sector</mark></td><td>A small piece of a track, often 512 bytes. It is the <mark class="u" data-why="No smaller piece can be read. This separates a sector from a track.">smallest unit the disk reads or writes</mark>.</td></tr>
<tr><td><mark class="s" data-why="Part 3: the same track on all surfaces.">Cylinder</mark></td><td>The tracks at the <mark class="u" data-why="The word every separates a cylinder from a track, which is on one surface only.">same distance from the center on every surface</mark>.</td></tr>
<tr><td>Head</td><td>The small part that reads and writes. There is <mark class="u" data-why="So the number of heads equals the number of surfaces.">one head per surface</mark>.</td></tr>
<tr><td>Arm</td><td>Moves the heads in and out across the tracks. All heads move together.</td></tr>
</table></div>
<p>Why do cylinders matter? All heads move together, so when one head is on track 50, every head is on track 50 of its own surface. The drive can read the whole cylinder without moving the arm again.</p>
<div class="note trap"><b>Trap.</b> A track is on one surface. A cylinder goes through all surfaces. A drive with 4 platters has 8 surfaces, so one cylinder has <mark class="n" data-why="4 platters × 2 surfaces, with one track on each.">8</mark> tracks.</div>
<h3>What Chapter 5 says about disks</h3>
<p>The slides put the disk under <mark class="p" data-why="The access method of a disk: jump near, then wait.">direct access</mark>: each block has its own address, the head jumps near it, and then it waits for the exact place. So the access time <mark class="t" data-why="This is why a disk is not random access, although people often say so.">depends on where the data is and where the head was before</mark>. RAM is random access: every address takes the same time. Tape is sequential access: you must pass everything before your data.</p>` },

    { id: "access-time", title: "Seek, rotate, transfer: the access time", lab: "disk-access", html: `
<p>Reading one sector has three steps, always in this order.</p>
<ol>
<li><mark class="s" data-why="Step 1 of every access."><b>Seek time:</b></mark> the <mark class="u" data-why="The clue for seek: the arm moves.">arm moves the head to the right track</mark>.</li>
<li><mark class="s" data-why="Step 2 of every access."><b>Rotational delay</b></mark> (also called rotational latency): the head is on the right track and <mark class="u" data-why="The clue for rotational delay: the head is already there and waits.">waits for the target sector to turn under it</mark>.</li>
<li><mark class="s" data-why="Step 3 of every access."><b>Transfer time:</b></mark> the sector passes under the head and <mark class="u" data-why="The clue for transfer: the bits move.">the bits are read or written</mark>.</li>
</ol>
<div class="note calc"><b>Formula.</b> Access time = <mark class="n" data-why="All three parts. Leaving one out is a common wrong choice.">seek time + rotational delay + transfer time</mark></div>
<h3>Average rotational delay</h3>
<p>The best case is no wait. The worst case is almost a full turn. On average the disk waits <mark class="p" data-why="Between no wait and a full turn, so half on average.">half a turn</mark>. There are 60,000 ms in a minute, so:</p>
<div class="note calc"><b>Formula.</b> Average rotational delay = <mark class="n" data-why="60,000 is the number of ms in a minute. The 2 is for half a turn.">60,000 / RPM / 2</mark> ms</div>
<div class="scroll"><table>
<tr><th>Speed</th><th>One full turn</th><th>Average rotational delay</th></tr>
<tr><td>5400 RPM</td><td>11.11 ms</td><td>5.56 ms</td></tr>
<tr><td>7200 RPM</td><td>8.33 ms</td><td><mark class="n" data-why="The value to remember, because 7200 RPM is the usual example.">4.17 ms</mark></td></tr>
<tr><td>10,000 RPM</td><td>6.00 ms</td><td>3.00 ms</td></tr>
<tr><td>15,000 RPM</td><td>4.00 ms</td><td>2.00 ms</td></tr>
</table></div>
<h3>Transfer time: two ways</h3>
<ul>
<li><b>From sectors per track.</b> In one turn, every sector of the track passes the head. One sector takes (time of one turn) / (sectors per track). At 7200 RPM with 500 sectors per track: 8.33 / 500 = 0.017 ms.</li>
<li><b>From the transfer rate.</b> Time = size / rate. With 1 MB = 1,000 KB, 100 MB/s is 100 KB per ms. So 4 KB takes 4 / 100 = 0.04 ms.</li>
</ul>
<h3>Worked example</h3>
<p>Average seek 9 ms, 7200 RPM, 100 MB/s, read 4 KB from a random place.</p>
<ol>
<li>Seek: 9 ms.</li>
<li>Rotational delay: 60,000 / 7200 / 2 = 4.17 ms.</li>
<li>Transfer: 4 / 100 = 0.04 ms.</li>
<li>Access time: 9 + 4.17 + 0.04 = <b>13.21 ms</b>. Almost all of it is mechanical movement.</li>
</ol>
<div class="note trap"><b>Two definitions.</b> Some books, such as Stallings, use access time for <mark class="t" data-why="Two books, two meanings. The problem set includes transfer, so include it on this exam.">seek + rotational delay only</mark> and add transfer after that. The Chapter 5 formula works the same way: T<sub>N</sub> = T<sub>A</sub> + N/R, where N/R is the transfer. Problem-set item II-22 includes all three parts, so use all three on this exam unless a question says otherwise.</div>` },

    { id: "sequential-random", title: "Sequential, random, and SSD", html: `
<p><mark class="s" data-why="One of a pair."><b>Random access pattern:</b></mark> <mark class="p" data-why="What it means. Slow on a hard disk.">many small requests in different places</mark>. Each one pays for a new seek and a new rotational delay. <mark class="s" data-why="The other one of the pair."><b>Sequential access pattern:</b></mark> <mark class="p" data-why="What it means. Fast on a hard disk.">one long run of neighboring sectors</mark>. The disk pays for <mark class="u" data-why="The movement is paid only once. This is why sequential reading is fast.">one seek and one rotational delay</mark>, then only transfers.</p>
<p>Use the same disk as before (9 ms seek, 4.17 ms rotational delay, 100 MB/s).</p>
<div class="scroll"><table>
<tr><th>Work</th><th>Time</th><th>Real speed</th></tr>
<tr><td>Read 4 KB at a random place</td><td>13.21 ms</td><td>0.004 MB / 0.01321 s = <mark class="n" data-why="Very slow, because almost all the time goes to movement.">0.3 MB/s</mark></td></tr>
<tr><td>Read 100 MB in one run</td><td>13.17 + 1000 = 1013.17 ms</td><td>100 MB / 1.013 s = 98.7 MB/s</td></tr>
</table></div>
<p>The disk is the same, but the sequential job is about 300 times faster per byte. So on a hard disk, <mark class="p" data-why="The practical advice that follows from the numbers.">avoid many small random requests</mark>.</p>
<h3>HDD versus SSD</h3>
<p>A <mark class="s" data-why="The device to compare with the hard disk.">solid-state drive (SSD)</mark> <mark class="p" data-why="How it keeps data: electric charge, not magnetism.">stores bits as charge in flash chips</mark>. It has <mark class="u" data-why="The fact that explains every other difference from a hard disk.">no moving parts</mark>, so it has <mark class="t" data-why="A question may give an SSD and ask for its seek time. Nothing moves, so there is none.">no seek time and no rotational delay</mark>.</p>
<div class="scroll"><table>
<tr><th></th><th>HDD</th><th>SSD</th></tr>
<tr><td>Storage</td><td>Magnetic platters</td><td>Flash memory chips</td></tr>
<tr><td>Random read</td><td>About 5 to 15 ms</td><td>Far below 1 ms</td></tr>
<tr><td>Weak point</td><td>Mechanical wear, shock</td><td>Cells wear out after many <mark class="u" data-why="The weak point of flash. A hard disk does not have this limit.">erase and write cycles</mark></td></tr>
<tr><td>Cost per byte</td><td>Lower</td><td>Higher</td></tr>
</table></div>
<p>Both keep data without power. An SSD must erase a whole block before it can write a page in it again. That is why its writes are more complex than its reads.</p>` },

    { id: "raid-idea", title: "What RAID is for: striping, mirroring, parity", html: `
<p><mark class="s" data-why="The term being defined.">RAID</mark> means <mark class="p" data-why="What the letters stand for. Redundant means it has extra copies.">redundant array of independent disks</mark> (the first paper said "inexpensive"). Several physical disks look like <mark class="p" data-why="What RAID does: many disks look like one.">one logical disk</mark> to the operating system.</p>
<p>There are two goals: <mark class="p" data-why="Goal 1. Striping gives it.">performance (speed)</mark> and <mark class="p" data-why="Goal 2. Mirroring and parity give it.">reliability (fault tolerance)</mark>. Fault tolerance means the system keeps working after a part fails.</p>
<h3>Three building blocks</h3>
<ul>
<li><mark class="s" data-why="Building block 1."><b>Striping:</b></mark> <mark class="p" data-why="What it does. The clue word is split.">split the data into blocks and spread them over the drives</mark>, so many drives work at the same time. This gives speed. It gives <mark class="t" data-why="Striping is part of safe levels too, so people think it protects. Alone it does not.">no protection by itself</mark>.</li>
<li><mark class="s" data-why="Building block 2."><b>Mirroring:</b></mark> <mark class="p" data-why="What it does. The clue word is copy.">write a full copy of every block</mark> on another drive. Simple and safe, but it uses a lot of space.</li>
<li><mark class="s" data-why="Building block 3."><b>Parity:</b></mark> <mark class="p" data-why="What it does. It needs less space than a copy.">store one extra block per stripe</mark>, <mark class="u" data-why="Parity is worked out, not copied. This is the difference from mirroring.">calculated from the data blocks</mark>. It can rebuild one lost block and uses less space than a copy.</li>
</ul>
<p>A <b>stripe</b> is one row of blocks, with one block on each drive.</p>
<h3>Parity is XOR</h3>
<p>XOR of a column of bits is <mark class="n" data-why="How to work out parity: count the 1s.">1 if the number of 1s is odd</mark>, and 0 if it is even. With the parity bit included, every column has an even number of 1s.</p>
<pre>D0 = 1011
D1 = 0110
D2 = 1100
P  = 0001      (D0 XOR D1 XOR D2)</pre>
<p>Now the drive with D1 fails. XOR <mark class="p" data-why="The recovery rule. Forgetting the parity block gives a wrong result.">all the blocks that are left, parity included</mark>:</p>
<pre>D0 = 1011
D2 = 1100
P  = 0001
D1 = 0110      (the lost block is back)</pre>
<div class="note must"><b>Why it works.</b> A value XORed with itself is 0. D0 and D2 are inside P, so they cancel, and only D1 is left. If two blocks are missing, one XOR equation is not enough.</div>` },

    { id: "raid-levels", title: "RAID 0, 1, 4, 5, 6 and 10", lab: "raid-lab", html: `
<p>In the table, N is the number of drives and every drive has the same size. The number of the level is only a name. <mark class="t" data-why="The numbers are names, not a ranking.">A higher number does not mean a better level.</mark></p>
<div class="scroll"><table>
<tr><th>Level</th><th>Method</th><th>Min. drives</th><th>Usable drives</th><th>Failures it always survives</th></tr>
<tr><td><mark class="s" data-why="Speed only.">RAID 0</mark></td><td><mark class="u" data-why="Only is the key word: no protection.">Striping only</mark></td><td>2</td><td>N (100%)</td><td><mark class="n" data-why="No copy and no parity, so the first failure loses data.">0</mark></td></tr>
<tr><td><mark class="s" data-why="The simple safe level.">RAID 1</mark></td><td><mark class="u" data-why="A full copy. Clue: same data on both drives.">Mirroring</mark></td><td>2</td><td><mark class="n" data-why="Every block is stored twice, so half the space is used for copies.">50%</mark> with two drives</td><td>1</td></tr>
<tr><td><mark class="s" data-why="The level with a bottleneck.">RAID 4</mark></td><td>Striping, parity on <mark class="u" data-why="This separates it from RAID 5.">one fixed drive</mark></td><td>3</td><td>N &minus; 1</td><td>1</td></tr>
<tr><td><mark class="s" data-why="The level asked most often.">RAID 5</mark></td><td>Striping, parity <mark class="u" data-why="This separates it from RAID 4. Clue: distributed parity.">spread over all drives</mark></td><td><mark class="n" data-why="Two drives for data and one drive's worth of parity is the smallest group that works.">3</mark></td><td><mark class="n" data-why="One drive's worth of space goes to parity.">N &minus; 1</mark></td><td>1</td></tr>
<tr><td><mark class="s" data-why="RAID 5 with one more parity.">RAID 6</mark></td><td>Striping, <mark class="u" data-why="Clue: double parity.">two different parity blocks</mark></td><td><mark class="n" data-why="Two parity blocks and at least two data blocks in each stripe.">4</mark></td><td>N &minus; 2</td><td><mark class="n" data-why="Two parity blocks can rebuild two lost blocks.">2</mark></td></tr>
<tr><td><mark class="s" data-why="RAID 1 and RAID 0 together.">RAID 10</mark></td><td><mark class="u" data-why="First mirror in pairs, then stripe over the pairs.">Striping over mirrored pairs</mark></td><td>4</td><td>N / 2</td><td>1</td></tr>
</table></div>
<h3>Example with 4 drives of 2 TB (8 TB raw)</h3>
<p>RAID 0 gives 8 TB. RAID 5 gives 3 &times; 2 = 6 TB. RAID 6 gives 2 &times; 2 = 4 TB. RAID 10 also gives 4 TB.</p>
<h3>RAID 5 layout with 4 drives</h3>
<div class="scroll"><table>
<tr><th></th><th>Drive 0</th><th>Drive 1</th><th>Drive 2</th><th>Drive 3</th></tr>
<tr><td>Stripe 0</td><td>D0</td><td>D1</td><td>D2</td><td><b>P0</b></td></tr>
<tr><td>Stripe 1</td><td>D4</td><td>D5</td><td><b>P1</b></td><td>D3</td></tr>
<tr><td>Stripe 2</td><td>D8</td><td><b>P2</b></td><td>D6</td><td>D7</td></tr>
<tr><td>Stripe 3</td><td><b>P3</b></td><td>D9</td><td>D10</td><td>D11</td></tr>
</table></div>
<p>The parity moves to a different drive in each stripe. In RAID 4 it would stay on drive 3, and that drive would be busy in every write.</p>
<h3>RAID 10 and luck</h3>
<p>With 4 drives there are two pairs. If two drives fail in different pairs, the data is safe. If they are in the same pair, the data is lost. So RAID 10 always survives 1 failure, and survives up to N/2 failures only <mark class="t" data-why="Two failures may be fine or fatal. It depends on which drives fail.">if no pair loses both drives</mark>.</p>
<div class="note trap"><b>Trap.</b> RAID 5 minimum is 3 drives, not 4. Four drives is the usual minimum for RAID 6 and RAID 10. Some controllers let you create RAID 10 with 2 drives, which is really just RAID 1.</div>` },

    { id: "small-write", title: "Reads, writes and the small-write penalty", html: `
<p>Reads are easy for every level: read from many drives at the same time. A mirror can read from <mark class="p" data-why="Both copies are the same, so two reads can run at once.">either copy</mark>. Writes are different, because the redundancy must be updated too.</p>
<h3>Changing one block in RAID 5</h3>
<p>When one data block changes, its parity block becomes wrong and must change too. The array does not need to read the whole stripe:</p>
<ol>
<li>Read the old data block.</li>
<li>Read the old parity block.</li>
<li>Calculate <mark class="n" data-why="Taking the old data out and putting the new data in. XOR does both.">new P = old P XOR old data XOR new data</mark>.</li>
<li>Write the new data block and the new parity block.</li>
</ol>
<p>So one small write costs <mark class="n" data-why="Two blocks change, and each one is read and then written.">4 disk operations (2 reads and 2 writes)</mark>. This is the <mark class="s" data-why="The name of this cost. A question may describe the 4 operations and ask for it.">small-write penalty</mark>.</p>
<pre>old D1 = 0110    new D1 = 1111    old P = 0001
new P  = 0001 XOR 0110 XOR 1111 = 1000</pre>
<p>Check with D0 = 1011 and D2 = 1100: 1011 XOR 1111 XOR 1100 = 1000. It matches.</p>
<div class="scroll"><table>
<tr><th>Level</th><th>Disk operations for one small write</th><th>Note</th></tr>
<tr><td>RAID 0</td><td>1</td><td>Fastest, no protection</td></tr>
<tr><td>RAID 1, RAID 10</td><td>2</td><td>One write per copy, at the same time</td></tr>
<tr><td>RAID 4</td><td>4</td><td>Every write needs the <mark class="t" data-why="RAID 4 and RAID 5 both cost 4. The difference is where the parity is.">same parity drive</mark>, so it is a bottleneck</td></tr>
<tr><td>RAID 5</td><td>4</td><td>Parity is spread, so writes to different stripes can overlap</td></tr>
<tr><td>RAID 6</td><td>6</td><td>Two parity blocks to read and write</td></tr>
</table></div>
<p>A write that fills a whole stripe is cheap. All new data is known, so the array calculates parity and writes everything at once. It reads nothing.</p>
<div class="note must"><b>How to choose.</b> Speed only: RAID 0. Many small random writes and safety: RAID 1 or RAID 10. Most space with one-failure safety: RAID 5. Large drives and long rebuilds: RAID 6.</div>` },

    { id: "mtbf", title: "MTBF, availability, and why RAID is not a backup", html: `
<p><mark class="s" data-why="The term being defined.">MTBF</mark> means <mark class="p" data-why="What the letters stand for.">mean time between failures</mark>: <mark class="u" data-why="Average is the key word. It is not a promise for one drive.">the average working time before a failure</mark>. It is an average over many drives, not a promise for one drive.</p>
<h3>More drives, earlier first failure</h3>
<p>If N drives fail independently, some drive in the group fails sooner than one drive alone.</p>
<div class="note calc"><b>Formula.</b> Average time to the first drive failure = <mark class="n" data-why="More drives, more chances that one fails.">MTBF of one drive / N</mark></div>
<p>Example: one drive has 1,000,000 hours. With 10 drives, the first failure comes after about 1,000,000 / 10 = 100,000 hours. So adding drives <mark class="u" data-why="It surprises many people: adding drives makes the first failure come sooner.">lowers</mark> the raw hardware MTBF of the array.</p>
<h3>Then why is RAID safer?</h3>
<p>Because a drive failure is not the same as data loss. In a redundant level, the first failure only puts the array in <mark class="s" data-why="The name for an array with one failed drive."><b>degraded mode</b></mark>: <mark class="p" data-why="The array keeps running. It is not data loss.">it still works</mark>, and it rebuilds the lost drive on a new one. Data is lost only if <mark class="u" data-why="The only way a redundant array loses data.">too many drives fail before the rebuild ends</mark>. That repair window is short, so data loss is rare.</p>
<p>The original RAID paper shows the size of this effect. It takes 100 disks of 30,000 hours each. Without redundancy, the array fails after about 30,000 / 100 = 300 hours, which is 12.5 days. With one check disk for every 10 data disks and a 1-hour repair, the time to data loss is about 820,000 hours.</p>
<div class="note trap"><b>Two true facts, one question.</b> More drives give more hardware failures. Redundancy protects <mark class="t" data-why="RAID does not make drives live longer. It keeps the data reachable when one dies.">availability of the data</mark>, not the hardware. RAID 0 has no redundancy, so there the first drive failure is also the data loss.</div>
<h3>RAID is not a backup</h3>
<p>RAID protects against a <mark class="u" data-why="The only danger RAID covers. Deleting, malware and fire are not covered.">drive failure</mark> only. If you delete a file, or malware encrypts it, or a program writes wrong data, the array copies that change to every mirror and parity block at once. Fire or theft takes all the drives together. A backup is <mark class="p" data-why="What a backup is.">a separate copy</mark>, <mark class="u" data-why="RAID has neither: its copies are in the same place and always current.">kept somewhere else, from an earlier time</mark>.</p>` },

    { id: "exam-twists", title: "How the exam twists it", html: `
<p>The questions on this topic are short. They test if you can separate words that look alike.</p>
<div class="scroll"><table>
<tr><th>If the question says</th><th>Think</th></tr>
<tr><td>"moves to the right track"</td><td><mark class="s" data-why="Clue: the arm moves.">Seek time</mark></td></tr>
<tr><td>"already on the track, waits for the sector"</td><td><mark class="s" data-why="Clue: already on the track, waiting.">Rotational delay</mark></td></tr>
<tr><td>"bits move to or from the disk"</td><td><mark class="s" data-why="Clue: bits move.">Transfer time</mark></td></tr>
<tr><td>"total time for the request"</td><td>Access time</td></tr>
<tr><td>"same data on both drives, 50%"</td><td>RAID 1</td></tr>
<tr><td>"striping, no redundancy"</td><td>RAID 0</td></tr>
<tr><td>"distributed parity, 3 drives"</td><td>RAID 5, survives 1 failure</td></tr>
<tr><td>"double parity, 4 drives"</td><td>RAID 6, survives 2 failures</td></tr>
</table></div>
<h3>Common wrong ideas</h3>
<ul>
<li>"RAID 0 is the safest because it is first." It is the <mark class="t" data-why="First in the list sounds like best. It has no protection at all.">least safe</mark>: any one failure loses the data.</li>
<li>"Rotational delay is a full turn." The <b>average</b> is <mark class="t" data-why="A full turn is the worst case. The average is half.">half a turn</mark>. A full turn is about the worst case.</li>
<li>"More RPM makes seek faster." RPM changes rotational delay and transfer. Seek is the arm.</li>
<li>"Mirroring raises the hardware MTBF." There are more drives, so a drive failure comes sooner. The data is what gets safer.</li>
<li>"RAID 5 loses 50%." It loses <mark class="n" data-why="One drive's worth of parity, whatever the number of drives.">one drive</mark> of space. With 5 drives, that is only 20%.</li>
</ul>
<div class="note must"><b>Quick method for RAID numbers.</b> Ask how many drives of space go to redundancy: RAID 0 none, RAID 5 one, RAID 6 two, RAID 1 and RAID 10 half. Subtract, then multiply by the drive size.</div>` }
  ],

  cheat: [
    `<mark class="s" data-why="The total for one request.">Access time</mark> = <mark class="n" data-why="Use all three on this exam.">seek + rotational delay + transfer</mark>. <mark class="t" data-why="Two meanings of the same term.">Some books leave transfer out</mark>.`,
    `<mark class="s" data-why="Step 1.">Seek</mark>: <mark class="u" data-why="Clue: the arm moves.">arm to the track</mark>. <mark class="s" data-why="Step 2.">Rotational delay</mark>: <mark class="u" data-why="Clue: already on the track.">wait for the sector</mark>. <mark class="s" data-why="Step 3.">Transfer</mark>: <mark class="u" data-why="Clue: data flows.">move the bits</mark>.`,
    `<mark class="s" data-why="Half a turn.">Average rotational delay</mark> = <mark class="n" data-why="ms in a minute, divided by turns, divided by 2.">60,000 / RPM / 2</mark> ms. 7200 RPM gives <mark class="n" data-why="The usual example.">4.17 ms</mark>.`,
    `<mark class="s" data-why="On one surface.">Track</mark> = <mark class="p" data-why="A ring.">circle on one surface</mark>. <mark class="s" data-why="The smallest unit.">Sector</mark> = <mark class="p" data-why="Often 512 bytes.">piece of a track</mark>. <mark class="s" data-why="Through all surfaces.">Cylinder</mark> = <mark class="p" data-why="No arm movement needed inside it.">same track number on all surfaces</mark>.`,
    `<mark class="s" data-why="Two ways to get it.">Transfer time</mark> = <mark class="n" data-why="Use it when you know the sectors.">turn time &times; sectors read / sectors per track</mark>, or <mark class="n" data-why="Use it when you know the MB per second.">size / rate</mark>.`,
    `<mark class="s" data-why="Many places.">Random reads</mark> <mark class="p" data-why="Slow on a hard disk.">pay seek and rotation every time</mark>. <mark class="s" data-why="One long run.">Sequential reads</mark> <mark class="p" data-why="Fast on a hard disk.">pay once</mark>. <mark class="s" data-why="No moving parts.">An SSD</mark> has <mark class="u" data-why="Nothing moves.">neither</mark>.`,
    `<mark class="s" data-why="Why RAID exists.">RAID goals</mark>: <mark class="p" data-why="Speed, and working after a failure.">performance and reliability</mark>.`,
    `<mark class="s" data-why="Striping.">RAID 0</mark>: min 2, <mark class="n" data-why="No space for protection.">100% usable</mark>, <mark class="t" data-why="The first failure loses the data.">survives 0</mark>. <mark class="s" data-why="Mirroring.">RAID 1</mark>: min 2, <mark class="n" data-why="Half is the copy.">50%</mark> (two drives), <mark class="n" data-why="The copy is left.">survives 1</mark>.`,
    `<mark class="s" data-why="One parity block per stripe.">RAID 5</mark>: <mark class="n" data-why="One drive's worth of parity.">min 3, N &minus; 1 usable, survives 1</mark>. <mark class="s" data-why="Two parity blocks per stripe.">RAID 6</mark>: <mark class="n" data-why="Two drives' worth of parity.">min 4, N &minus; 2 usable, survives 2</mark>.`,
    `<mark class="s" data-why="Mirrored pairs, then striping.">RAID 10</mark>: min 4, <mark class="n" data-why="Half is copies.">50% usable</mark>, <mark class="n" data-why="One failure never breaks a pair completely.">always survives 1</mark>, more only if <mark class="t" data-why="Two failures may be fine or fatal.">no pair loses both drives</mark>.`,
    `<mark class="s" data-why="How to get it back.">Lost block</mark> = <mark class="p" data-why="Parity included.">XOR of all surviving blocks in the stripe</mark>. <mark class="s" data-why="One block changes.">RAID 5 small write</mark> = <mark class="n" data-why="Old data and old parity, then the new ones.">2 reads + 2 writes</mark>.`,
    `<mark class="s" data-why="Time to the first drive failure.">Array hardware MTBF</mark> = <mark class="n" data-why="More drives, earlier failure.">one-drive MTBF / N</mark>. It goes <mark class="u" data-why="This surprises many people.">down</mark>, but redundancy keeps data available. <mark class="t" data-why="It copies mistakes too.">RAID is not a backup</mark>.`
  ],

  cards: [
    ["What is a platter?", "A round plate with a magnetic coating. It has two surfaces that can store data."],
    ["Track, sector, cylinder: what is each one?", "Track: one circle on one surface. Sector: a small piece of a track. Cylinder: the tracks at the same distance from the center on all surfaces."],
    ["What does the spindle do?", "It holds the platters and turns them together at a fixed speed, given in RPM."],
    ["What is seek time?", "The time the arm needs to move the head to the right track."],
    ["What is rotational delay?", "The wait, with the head already on the right track, until the target sector turns under the head."],
    ["What is transfer time?", "The time to read or write the bits while the sector passes under the head."],
    ["Which three parts make up disk access time in our problem set?", "Seek time + rotational delay + transfer time."],
    ["How do some books define access time in a different way?", "As seek time + rotational delay only. They add transfer time after that."],
    ["Formula for average rotational delay in ms?", "60,000 / RPM / 2, because on average the disk waits half a turn."],
    ["Average rotational delay at 7200 RPM?", "8.33 / 2 = 4.17 ms."],
    ["How do you get the transfer time of one sector from RPM?", "Time of one turn divided by the number of sectors per track."],
    ["Why are sequential reads much faster than random reads on an HDD?", "They pay for one seek and one rotational delay, then only transfer. Random reads pay for both on every request."],
    ["Which two parts of HDD access time does an SSD not have?", "Seek time and rotational delay, because it has no moving parts."],
    ["What access method do the Chapter 5 slides give for a disk?", "Direct access: jump near the block, then wait for the exact place. The time depends on location and on the previous location."],
    ["What are the two main goals of RAID?", "Performance (speed) and reliability (fault tolerance)."],
    ["Striping versus mirroring?", "Striping spreads different blocks over the drives for speed. Mirroring writes the same block to two drives for safety."],
    ["RAID 0: minimum drives, usable space, failures survived?", "2 drives, 100% usable, 0 failures."],
    ["RAID 1 with two drives: usable space, failures survived?", "50% usable, survives 1 failure."],
    ["RAID 5: minimum drives, usable space, failures survived?", "3 drives, N &minus; 1 drives usable, survives 1 failure."],
    ["RAID 6: minimum drives, usable space, failures survived?", "4 drives, N &minus; 2 drives usable, survives any 2 failures."],
    ["RAID 10: when can it survive two failures?", "When the two failed drives are in different mirrored pairs. Two failures in the same pair lose data."],
    ["RAID 4 versus RAID 5?", "RAID 4 keeps all parity on one drive, which is a write bottleneck. RAID 5 spreads the parity over all drives."],
    ["How do you rebuild a lost block in RAID 5?", "XOR all the surviving blocks of the stripe, parity included."],
    ["Why does a small write in RAID 5 need 4 disk operations?", "Read old data, read old parity, write new data, write new parity."],
    ["Formula for the new parity after a small write?", "new P = old P XOR old data XOR new data."],
    ["What happens to the raw hardware MTBF when you add drives to an array?", "It goes down, to about the MTBF of one drive divided by N, because more parts can fail."],
    ["Why is RAID not a backup?", "Deleted, encrypted or wrong data is written to all drives at once. RAID protects only against drive failure."]
  ],

  quiz: [
    { q: "A drive has 3 platters and data on both sides of each one. How many tracks does one cylinder contain?",
      c: ["1", "3", "6", "12"], a: 2,
      why: "A cylinder has one track from every surface. 3 platters &times; 2 surfaces = 6 tracks.",
      not: ["That is a single track on a single surface.", "This counts platters. Each platter has two surfaces.", "", "This multiplies by two one time too many."] },
    { q: "What is the average rotational delay of a disk that spins at 10,000 RPM?",
      c: ["3 ms", "6 ms", "1.5 ms", "10 ms"], a: 0,
      why: "One turn takes 60,000 / 10,000 = 6 ms. The average wait is half a turn, 3 ms.",
      not: ["", "This is a full turn, which is about the worst case.", "This is a quarter of a turn.", "The RPM number is not a time. Divide 60,000 by it first."] },
    { q: "A disk has an average seek of 5 ms, spins at 15,000 RPM and transfers 200 MB/s. What is the average access time (all three parts) for a 200 KB read? Use 1 MB = 1,000 KB.",
      c: ["7 ms", "10 ms", "6 ms", "8 ms"], a: 3,
      why: "Seek 5 ms. Rotation 60,000 / 15,000 / 2 = 2 ms. Transfer 200 / 200 = 1 ms. The total is 8 ms.",
      not: ["This leaves out the 1 ms transfer.", "This uses a full turn (4 ms) and not half a turn.", "This leaves out the rotational delay.", ""] },
    { q: "A company replaces a 7200 RPM disk with a 15,000 RPM disk that has the same arm mechanism. Which part of the access time stays the same?",
      c: ["Transfer time", "Seek time", "Rotational delay", "The time of one full turn"], a: 1,
      why: "Seek time depends on the arm. The spindle speed changes only what depends on rotation.",
      not: ["Faster rotation moves the bits past the head faster, so transfer time drops.", "", "Rotational delay is half a turn, so it drops when RPM rises.", "One turn takes 60,000 / RPM ms, so it gets shorter."] },
    { q: "A track has 250 sectors and the disk turns at 6000 RPM. How long does it take to read 50 neighboring sectors after the first one reaches the head?",
      c: ["0.2 ms", "5 ms", "2 ms", "10 ms"], a: 2,
      why: "One turn takes 60,000 / 6000 = 10 ms. 50 of 250 sectors is one fifth of a turn, 2 ms.",
      not: ["This is off by a factor of 10. One fifth of 10 ms is 2 ms.", "This is half a turn, the average rotational delay. The first sector has already arrived.", "", "This is a full turn, enough for all 250 sectors."] },
    { q: "A program reads 1,000 blocks of 4 KB from random places on an HDD. What uses most of the time?",
      c: ["Moving the arm and waiting for the platter, again for each block", "Sending 4 MB through the cable", "Copying the blocks from RAM to cache", "Changing the magnetic bits to 0 and 1"], a: 0,
      why: "Each random block needs its own seek and rotational delay, about 10 ms or more. The transfer of 4 KB takes a tiny part of 1 ms.",
      not: ["", "4 MB at 100 MB/s takes about 40 ms in total, but the seeks and waits take many seconds.", "RAM and cache work in nanoseconds, so this is not the slow part.", "Reading does not change the bits, and the transfer is very short."] },
    { q: "Why can an SSD answer a small random read much faster than an HDD?",
      c: ["Its platters spin at a higher RPM", "It loses data without power, like RAM, and gains speed from that", "It keeps every file in one sequential run", "It has no arm to move and no platter to wait for"], a: 3,
      why: "An SSD uses flash chips. There is no seek and no rotational delay, so any address is reached quickly.",
      not: ["An SSD has no platters.", "An SSD is non-volatile. It keeps data without power.", "Files can be anywhere in the flash. Position matters little because nothing moves.", ""] },
    { q: "A disk moves its head from track 10 to track 60 and then waits for sector 7. In the Chapter 5 terms, why is this <b>direct</b> access and not <b>random</b> access?",
      c: ["Because the disk reads all tracks from 0 to 60 in order", "Because the time depends on where the data is and where the head was", "Because the block has no address of its own", "Because data is found by comparing contents"], a: 1,
      why: "In direct access the head jumps near the block, and the time changes with the distance. In random access, like RAM, every address takes the same time.",
      not: ["That describes sequential access, like tape. The arm moves past tracks without reading them.", "", "Each block on a disk does have a unique address.", "That is associative access, used in some caches."] },
    { q: "Which pair shows what striping and mirroring each give?",
      c: ["Striping: a second copy. Mirroring: more usable space.", "Striping: parity. Mirroring: lower cost per byte.", "Striping: parallel speed. Mirroring: a second copy.", "Striping: lower rotational delay per drive. Mirroring: higher RPM."], a: 2,
      why: "Striping spreads blocks so that drives work in parallel. Mirroring writes each block twice so that one drive can fail.",
      not: ["The two are swapped, and mirroring reduces usable space.", "Plain striping has no parity, and mirroring raises the cost per byte.", "", "RAID does not change how fast one drive spins."] },
    { q: "Six 4 TB drives are set up as RAID 5. What is the usable capacity?",
      c: ["20 TB", "24 TB", "16 TB", "12 TB"], a: 0,
      why: "RAID 5 uses one drive of space for parity. (6 &minus; 1) &times; 4 = 20 TB.",
      not: ["", "This is the raw space, the RAID 0 answer.", "This takes away two drives, the RAID 6 answer.", "This is half, the RAID 10 answer."] },
    { q: "Eight 2 TB drives must survive <b>any</b> two drive failures. Which choice does this and gives the most space?",
      c: ["RAID 5, 14 TB", "RAID 10, 8 TB", "RAID 0, 16 TB", "RAID 6, 12 TB"], a: 3,
      why: "RAID 6 keeps two parity blocks per stripe, so any two drives can fail. It leaves (8 &minus; 2) &times; 2 = 12 TB.",
      not: ["RAID 5 survives only one failure.", "RAID 10 loses data if the two failures hit the same pair, and it has less space.", "RAID 0 survives no failure.", ""] },
    { q: "A RAID 10 array has pairs (0, 1), (2, 3) and (4, 5). Which set of failed drives destroys data?",
      c: ["0, 2 and 4", "2 and 3", "1 and 4", "1, 3 and 5"], a: 1,
      why: "Drives 2 and 3 are the two copies of the same blocks. When both fail, no copy is left.",
      not: ["Each pair still has one working drive, so all blocks survive.", "", "These two drives are in different pairs.", "Three failures, but still one working drive in each pair."] },
    { q: "A RAID 5 stripe has these blocks. The drive with D1 has failed. What was D1?", code: "D0 = 1100\nD1 = ????\nD2 = 0101\nP  = 1010",
      c: ["1001", "1100", "0011", "0110"], a: 2,
      why: "D1 = 1100 XOR 0101 XOR 1010. First 1100 XOR 0101 = 1001, then 1001 XOR 1010 = 0011.",
      not: ["This is only D0 XOR D2. The parity block was left out.", "This is a copy of D0. RAID 5 keeps parity, not copies.", "", "This is D0 XOR P. D2 was left out."] },
    { q: "In RAID 5, one data block changes from <code>0011</code> to <code>0101</code>. The old parity is <code>1000</code>. What is the new parity?",
      c: ["1110", "0110", "1101", "1000"], a: 0,
      why: "new P = old P XOR old data XOR new data = 1000 XOR 0011 XOR 0101 = 1110.",
      not: ["", "This is old data XOR new data. It still needs the old parity.", "This is old P XOR new data. The old data was not removed.", "This is the old parity. One data block changed, so the parity must change too."] },
    { q: "How many disk operations does one small write (one block) need in RAID 5 with the read-modify-write method?",
      c: ["1: write the data", "2: write the data and the parity", "3: read the parity, write the data and the parity", "4: read data and parity, write data and parity"], a: 3,
      why: "The array needs the old data and old parity to calculate the new parity. That is 2 reads and then 2 writes.",
      not: ["This is RAID 0. It would leave the parity wrong.", "The new parity cannot be known without the old values.", "The old data is also needed, to cancel it out of the parity.", ""] },
    { q: "What problem of RAID 4 does RAID 5 reduce?",
      c: ["RAID 4 loses half of its space", "All small writes wait for the same parity drive", "RAID 4 cannot survive a drive failure", "RAID 4 needs at least five drives"], a: 1,
      why: "RAID 4 keeps parity on one fixed drive, so every small write uses that drive. RAID 5 spreads parity, so writes can go in parallel.",
      not: ["RAID 4 uses only one drive for parity, the same as RAID 5.", "", "RAID 4 survives one failure, the same as RAID 5.", "RAID 4 needs three drives, the same as RAID 5."] },
    { q: "One drive has an MTBF of 800,000 hours. What is the average time to the first drive failure in an array of 16 such drives?",
      c: ["12,800,000 hours", "800,000 hours", "50,000 hours", "784,000 hours"], a: 2,
      why: "With 16 drives the first failure comes about 16 times sooner: 800,000 / 16 = 50,000 hours.",
      not: ["This multiplies. More drives means more failures, not fewer.", "This is one drive alone. The number of drives matters.", "", "This subtracts 16,000 hours, and the correct step is to divide by 16."] },
    { q: "A 10-drive RAID 6 array has a lower hardware MTBF than one drive, but its data is safer. Why are both true?",
      c: ["A drive fails sooner, but the array still works and rebuilds before too many fail", "RAID 6 makes each drive wear out more slowly", "The controller hides failed drives from the MTBF count", "RAID 6 keeps ten full copies of each file"], a: 0,
      why: "MTBF counts hardware failures, and ten drives have more of them. Data is lost only if a third drive fails during the repair time.",
      not: ["", "RAID does not change the wear of a single drive.", "The failures are real and must be repaired.", "RAID 6 uses two parity blocks per stripe, not full copies."] },
    { q: "A student deletes a project folder by mistake on a RAID 1 array. Both drives are healthy. What can RAID do?",
      c: ["Copy the folder back from the second drive", "Rebuild the folder with XOR", "Restore yesterday's version from the mirror", "Nothing: the delete was done on both drives"], a: 3,
      why: "A mirror repeats every change at once, including mistakes. Only a separate backup from an earlier time can bring the folder back.",
      not: ["The second drive has the same delete.", "RAID 1 has no parity, and XOR rebuilds a failed drive, not an old version.", "A mirror holds the present state only. It has no history.", ""] },
    { q: "Four 3 TB drives are used. Which list of usable space is correct?",
      c: ["RAID 0 = 9 TB, RAID 5 = 6 TB, RAID 10 = 6 TB", "RAID 0 = 12 TB, RAID 5 = 9 TB, RAID 10 = 6 TB", "RAID 0 = 12 TB, RAID 5 = 6 TB, RAID 10 = 9 TB", "RAID 0 = 6 TB, RAID 5 = 9 TB, RAID 10 = 12 TB"], a: 1,
      why: "RAID 0 uses all: 4 &times; 3 = 12. RAID 5 loses one drive: 9. RAID 10 loses half: 6.",
      not: ["RAID 0 has no redundancy, so it loses no space.", "", "The RAID 5 and RAID 10 values are swapped.", "RAID 0 and RAID 10 are swapped."] }
  ],

  ps: [
    { n: "II-21", q: "The head is already on the correct track. What do we call the time until the wanted sector comes around under it?",
      c: ["Seek time", "Rotational delay", "Transfer time", "Access time"], a: 1,
      why: "The arm has finished moving, so the only wait left is for the platter to turn. That wait is the rotational delay, half a turn on average.",
      not: ["Seek time is the arm movement to the track. The question says that is already done.", "", "Transfer starts only when the sector is under the head.", "Access time is the total, not this one wait."],
      trap: "The words \"once the head is on the track\" remove seek time from the choices." },
    { n: "II-22", q: "Which combination describes the access time of a magnetic disk best?",
      c: ["Seek time, rotational delay and transfer time", "Only rotational delay and cache hit time", "Only seek time and CPU time", "Transfer time minus seek time"], a: 0,
      why: "A request must move the arm, wait for the sector, and then move the bits. The three times add up.",
      not: ["", "Cache hit time belongs to cache memory, and seek is missing.", "CPU time is not part of the disk mechanism, and rotation is missing.", "The parts are added. Nothing is subtracted."],
      trap: "Some books call only seek + rotational delay the access time. That is not one of the choices, so the three-part answer is the best one." },
    { n: "II-23", q: "Compared with one drive, how does adding more independent drives to a RAID array usually change the MTBF of the whole array?",
      c: ["MTBF goes up, because the data is duplicated", "The raw hardware MTBF goes down, because more parts can fail, but redundancy protects the availability of the data", "MTBF does not change, whatever the number of drives", "Mechanical wear disappears completely"], a: 1,
      why: "With N drives, the first drive failure comes about N times sooner. Redundant levels continue to work after that failure, so the data stays available.",
      not: ["Duplicating data makes the data safer. It does not make the hardware fail less often.", "", "Each added drive is one more part that can fail, so the number matters.", "Every drive still has moving parts that wear."],
      trap: "Separate the two ideas: hardware failures happen more often, but data loss happens less often. The premise says \"RAID\" in general, and RAID 0 has no redundancy to protect anything." },
    { n: "II-24", q: "What two main goals do we have when we join several physical disks into a RAID array?",
      c: ["Speed (performance) and fault tolerance (reliability)", "A lower electricity bill and a smaller monitor", "Taking the place of RAM and CPU caches", "Automatic compression of video files"], a: 0,
      why: "Striping lets drives work in parallel, which gives speed. Mirroring or parity lets the array survive a drive failure, which gives reliability.",
      not: ["", "More drives use more power, and the monitor has no relation to storage.", "RAID is still secondary storage, far slower than RAM and cache.", "RAID places blocks on drives. It does not compress files."] },
    { n: "II-25", q: "Which level writes identical data to the drives, so that a two-drive mirror has 50% usable capacity?",
      c: ["RAID 0", "RAID 1", "RAID 5", "RAID 6"], a: 1,
      why: "RAID 1 is mirroring. Two drives hold the same data, so only one drive of space is usable.",
      not: ["RAID 0 stripes different data over the drives and keeps 100% of the space.", "", "RAID 5 uses parity, not copies, and needs at least 3 drives.", "RAID 6 uses two parity blocks and needs at least 4 drives."],
      trap: "RAID 6 with 4 drives also has 50% usable space, but it does not duplicate the data." },
    { n: "II-26", q: "What is the minimum number of drives for RAID 5, and how many drives can fail at the same time without data loss?",
      c: ["2 drives, 1 failure", "3 drives, 1 failure", "4 drives, 2 failures", "5 drives, 3 failures"], a: 1,
      why: "RAID 5 needs at least two data blocks and one parity block per stripe, so 3 drives. One XOR parity can rebuild only one missing block.",
      not: ["RAID 5 needs at least two data blocks and one parity block in each stripe, so 2 drives are not enough.", "", "RAID 6 has two parity blocks, so it needs one more drive and survives one more failure.", "No standard level in this course has these numbers. Single parity never survives 3 failures."],
      trap: "Choice c is the RAID 6 pair. Remember 5: 3 and 1. Remember 6: 4 and 2." }
  ],

  refs: [
    ["Operating Systems: Three Easy Pieces, chapter 37, Hard Disk Drives. R. and A. Arpaci-Dusseau, University of Wisconsin", "https://pages.cs.wisc.edu/~remzi/OSTEP/file-disks.pdf"],
    ["Operating Systems: Three Easy Pieces, chapter 38, RAID. R. and A. Arpaci-Dusseau, University of Wisconsin", "https://pages.cs.wisc.edu/~remzi/OSTEP/file-raid.pdf"],
    ["Operating Systems: Three Easy Pieces, chapter 44, Flash-based SSDs. R. and A. Arpaci-Dusseau, University of Wisconsin", "https://pages.cs.wisc.edu/~remzi/OSTEP/file-ssd.pdf"],
    ["A Case for Redundant Arrays of Inexpensive Disks. D. Patterson, G. Gibson, R. Katz (web copy, UCLA)", "https://lasr.cs.ucla.edu/classes/239_1.fall97/papers/raidocr.html"],
    ["Hard Drives, lecture notes. University of California San Diego", "https://cseweb.ucsd.edu/classes/sp17/cse291-a/applications/ln/lecture2.html"],
    ["Seek time, rotational latency and transfer time, lecture notes. NPTEL, India", "https://archive.nptel.ac.in/content/storage2/courses/106104021/lecture4/4_11.htm"],
    ["RAID level summary. IBM documentation", "https://www.ibm.com/docs/POWER8/p8ebk/raidlevelsummary.htm"],
    ["Should I use RAID for backup? Ask Leo", "https://askleo.com/raid-for-backup/"]
  ]
});

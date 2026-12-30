CSC.topic({
  id: "memory", n: 7, title: "Internal and external memory", short: "Memory",
  source: "Chapter 5 slides",
  intro: "How a computer mixes small fast memory with large slow memory so that it feels both large and fast. The problem set has no items on it, but the finals may cover it. Expect definitions and short calculations.",
  sections: [
    { id: "basics", title: "Describing a memory, and four ways to access it", html: `
<p>Every memory device can be described with the same short list of questions.</p>
<div class="scroll"><table>
<tr><th>Characteristic</th><th>Internal memory</th><th>External memory</th></tr>
<tr><td>Location</td><td>Registers, cache, main memory (RAM)</td><td>Magnetic disk, optical disc, tape</td></tr>
<tr><td>Capacity</td><td>Counted in words or bytes. Smaller</td><td>Counted in bytes. Much larger</td></tr>
<tr><td>Unit of transfer</td><td>A <mark class="k">word</mark>, set by the data bus width</td><td>A <mark class="k">block</mark>, much larger than a word</td></tr>
</table></div>
<p>The <b>addressable unit</b> is the smallest piece that has its own address. In most computers it is one byte.</p>
<h3>Access methods</h3>
<div class="scroll"><table>
<tr><th>Method</th><th>How the data is found</th><th>Does the time depend on the place?</th><th>Example</th></tr>
<tr><td><mark class="k">Sequential</mark></td><td>Start at the beginning and read in order</td><td>Yes</td><td>Tape</td></tr>
<tr><td><mark class="k">Direct</mark></td><td>Jump near the block, then search a little</td><td>Yes</td><td>Disk</td></tr>
<tr><td><mark class="k">Random</mark></td><td>Go to the exact address</td><td>No</td><td>RAM</td></tr>
<tr><td><mark class="k">Associative</mark></td><td>Compare part of the contents with what you want</td><td>No</td><td>Cache</td></tr>
</table></div>
<p><b>Example.</b> A song on a cassette is sequential: you pass every song before it. A page in a book with a table of contents is close to direct: you open near the page, then turn a few pages.</p>
<div class="note trap"><b>Trap.</b> A disk is <mark class="t">direct access, not random access</mark>. The head has to move, so the time depends on where it was before.</div>
<h3>Physical types</h3>
<p><b>Volatile</b> memory loses its data without power (RAM). <b>Non-volatile</b> memory keeps it (disk, tape, ROM). The slides list semiconductor, magnetic and optical memory as the main types.</p>` },

    { id: "performance", title: "Access time, cycle time, transfer rate", html: `
<ul>
<li><b>Access time</b>: from giving the address to <mark class="k">having the data</mark> (or finishing the write).</li>
<li><b>Cycle time</b>: access time plus the <mark class="k">recovery time</mark> before the next access may start.</li>
<li><b>Transfer rate</b>: how much data moves per second. For RAM, rate = <mark class="n">1 / cycle time</mark>.</li>
</ul>
<h3>Worked example: RAM</h3>
<p>Access time is 60 ns and recovery is 40 ns. The cycle time is 60 + 40 = <mark class="n">100 ns</mark>. The memory can do 1 / 100 ns = 10 million accesses per second.</p>
<h3>Memory that is not random access</h3>
<div class="note calc"><b>Time to read N bits.</b> <mark class="n">T<sub>N</sub> = T<sub>A</sub> + N / R</mark>. T<sub>A</sub> is the average access time, N is the number of bits, R is the transfer rate in bits per second.</div>
<p><b>Example.</b> A disk has T<sub>A</sub> = 10 ms and R = 8 Mbps. You read 4,000 bytes.</p>
<ol>
<li>Change bytes to bits: 4,000 × 8 = 32,000 bits.</li>
<li>N / R = 32,000 / 8,000,000 = 0.004 s = 4 ms.</li>
<li>T<sub>N</sub> = 10 + 4 = <mark class="n">14 ms</mark>.</li>
</ol>
<h3>Transfer rate from a total</h3>
<p>The slides use 25 GB in 2 minutes: 25 / 120 = <mark class="n">0.208 GB/s</mark>. Change minutes to seconds first.</p>
<div class="note trap"><b>Trap.</b> R is in bits per second. If the size is given in bytes, <mark class="t">multiply by 8</mark> before you divide.</div>` },

    { id: "hierarchy", title: "The memory hierarchy and locality", html: `
<p>No single memory is fast, large and cheap. So computers stack several kinds:</p>
<p>registers → L1 cache → L2 cache → main memory → disk cache → magnetic disk → optical → tape</p>
<p>When you go <b>down</b> the list, four things change:</p>
<ul>
<li>cost per bit <mark class="k">decreases</mark></li>
<li>capacity <mark class="k">increases</mark></li>
<li>access time <mark class="k">increases</mark> (slower)</li>
<li>how often the CPU uses that level <mark class="k">decreases</mark></li>
</ul>
<p>The last point is why the design works. If most requests stop at the top, the average time stays near the top level's time.</p>
<h3>Locality of reference</h3>
<p>Programs do not use memory evenly. They repeat themselves in two ways.</p>
<ul>
<li><mark class="k">Temporal locality</mark>: something used now will probably be used again soon. Example: the counter <code>i</code> of a loop.</li>
<li><mark class="k">Spatial locality</mark>: something near the last address will probably be used soon. Example: <code>a[0]</code>, <code>a[1]</code>, <code>a[2]</code>.</li>
</ul>
<p>A cache uses temporal locality when it keeps recent blocks. It uses spatial locality when it loads a whole line instead of one word.</p>
<h3>Cost and design questions</h3>
<p>The design questions are: how much, how fast, how expensive? The total cost of a hierarchy is the sum of cost per unit × capacity over all levels.</p>
<div class="note trap"><b>Trap.</b> Memory words: <mark class="t">"higher level" means closer to the CPU</mark>, so it is smaller and faster, not larger.</div>` },

    { id: "hits", title: "Hits, misses and effective access time", lab: "mem-eat", html: `
<p>A <b>hit</b> means the data is found in the level being searched. Otherwise it is a <b>miss</b>, and the request goes one level down. For one level, <mark class="n">hit rate + miss rate = 100%</mark>.</p>
<h3>The hit rate of a level counts only what reaches it</h3>
<p>The CPU makes 1,000 requests. L1 serves 800. L2 receives the other 200 and serves 150.</p>
<ul>
<li>L1 hit rate = 800 / 1,000 = 80%.</li>
<li>L2 hit rate = 150 / 200 = <mark class="n">75%</mark>. This is its <b>local</b> hit rate.</li>
<li>L2 serves 150 / 1,000 = 15% of all requests. This share is not its hit rate.</li>
</ul>
<p>The lowest level has a hit rate of <mark class="k">100%</mark>, because everything that gets there is found.</p>
<h3>Two formulas from the slides</h3>
<div class="note calc"><b>Two-level form.</b> <mark class="n">T<sub>A</sub> = h × M1 + (1 − h)(M1 + M2)</mark><br>M1 and M2 are the access times of the first and second level, and h is the hit rate. A miss pays for both, because the first level was checked before the second.</div>
<div class="note calc"><b>Hit and miss form.</b> <mark class="n">T<sub>av</sub> = T<sub>hit</sub> × P<sub>hit</sub> + T<sub>miss</sub> × P<sub>miss</sub></mark><br>Use it for each level of a deeper hierarchy, and start at the bottom.</div>
<p>They agree when T<sub>miss</sub> is the <b>full</b> time of a request that misses, so T<sub>miss</sub> = M1 + M2. Both also shrink to a short form: M1 + (1 − h) × M2.</p>
<h3>Worked example: two levels</h3>
<p>h = 0.9, M1 = 2 ns, M2 = 50 ns.</p>
<ul>
<li>First form: 0.9 × 2 + 0.1 × (2 + 50) = 1.8 + 5.2 = <mark class="n">7 ns</mark>.</li>
<li>Second form: T<sub>miss</sub> = 52 ns, so 2 × 0.9 + 52 × 0.1 = 7 ns.</li>
<li>Short form: 2 + 0.1 × 50 = 7 ns.</li>
</ul>
<h3>Worked example: three levels, bottom up</h3>
<p>L1: 80%, 1 ns. L2: 75%, 10 ns. Main memory: 100 ns.</p>
<ol>
<li>Main memory always hits: 100 ns.</li>
<li>At L2: 10 + 0.25 × 100 = 35 ns.</li>
<li>At L1: 1 + 0.2 × 35 = <mark class="n">8 ns</mark>.</li>
</ol>
<div class="note trap"><b>Trap.</b> Read what the question gives. "Access time of main memory is 50 ns" means a miss costs <mark class="t">M1 + M2</mark>. "A miss takes 50 ns in total" means you put 50 straight into T<sub>miss</sub>.</div>
<p class="soft">The slides also define an access frequency for level i. The product (1 − h1)(1 − h2)...(1 − hi) is the share of requests that miss levels 1 to i. The share served <b>at</b> level i uses hi as its last factor: here 0.2 × 0.75 = 0.15.</p>` },

    { id: "chips", title: "SRAM, DRAM and ROM", html: `
<p><b>RAM</b> can be read and written, and it is volatile. The name is loose, because other semiconductor memory such as ROM is random access too.</p>
<div class="scroll"><table>
<tr><th></th><th>DRAM (dynamic)</th><th>SRAM (static)</th></tr>
<tr><td>A bit is stored as</td><td>Charge in a <mark class="k">capacitor</mark></td><td>The state of an on/off switch circuit (<mark class="k">flip-flop</mark>)</td></tr>
<tr><td>Refresh</td><td><mark class="k">Needed</mark>, because the charge leaks</td><td>Not needed while power is on</td></tr>
<tr><td>Cell</td><td>Simple and small: 1 transistor and 1 capacitor</td><td>Complex and larger: usually 6 transistors</td></tr>
<tr><td>Cost per bit</td><td>Lower</td><td>Higher</td></tr>
<tr><td>Speed</td><td>Slower</td><td>Faster</td></tr>
<tr><td>Used for</td><td><mark class="k">Main memory</mark></td><td><mark class="k">Cache</mark></td></tr>
</table></div>
<div class="note trap"><b>Trap.</b> SRAM needs no refresh, but it is <mark class="t">still volatile</mark>. Turn the power off and the data is lost.</div>
<h3>ROM types</h3>
<p><b>ROM</b> keeps its data without power. It holds things that rarely change, such as the BIOS, function tables and microprograms.</p>
<div class="scroll"><table>
<tr><th>Type</th><th>How it is written</th><th>How it is erased</th></tr>
<tr><td>Mask ROM</td><td>During manufacture. Costly for small numbers</td><td>Never</td></tr>
<tr><td>PROM</td><td>Once, with a special programmer</td><td>Never</td></tr>
<tr><td>EPROM</td><td>Electrically</td><td><mark class="k">Ultraviolet light</mark>, the whole chip</td></tr>
<tr><td>EEPROM</td><td>Electrically</td><td><mark class="k">Electrically</mark>, in place</td></tr>
</table></div>
<p>EPROM and EEPROM are called read-mostly memory. Writing an EEPROM takes much longer than reading it. Flash memory is a later relative of EEPROM that erases whole blocks at a time.</p>` },

    { id: "mapping", title: "Cache lines and mapping", lab: "mem-cache", html: `
<p>A <b>cache</b> is a small fast memory between the CPU and main memory. Data moves in fixed pieces. A piece is a <b>block</b> in main memory and fills one <b>line</b> in the cache.</p>
<div class="note calc"><b>Number of lines.</b> lines = cache size / line size. Example: 8,192 / 64 = <mark class="n">128 lines</mark>.</div>
<p>If you ask for 4 bytes, the cache still loads the whole 64-byte line. Spatial locality says you will soon need the rest.</p>
<h3>Where may block 12 go in an 8-line cache?</h3>
<div class="scroll"><table>
<tr><th>Mapping</th><th>Rule</th><th>Block 12</th></tr>
<tr><td>Direct mapped</td><td>line = block mod lines</td><td>12 mod 8 = <mark class="n">line 4</mark> only</td></tr>
<tr><td>2-way set associative</td><td>set = block mod sets, and there are 8 / 2 = 4 sets</td><td>12 mod 4 = <mark class="n">set 0</mark>, either line</td></tr>
<tr><td>Fully associative</td><td>No rule</td><td>Any of the 8 lines</td></tr>
</table></div>
<p>Many blocks share a line, so the cache stores a <b>tag</b> with each line. The tag tells <mark class="k">which block is there now</mark>.</p>
<div class="scroll"><table>
<tr><th>Mapping</th><th>Good</th><th>Bad</th></tr>
<tr><td>Direct</td><td>Simple and cheap: one tag to compare</td><td>Two blocks with the same line push each other out, even if other lines are empty</td></tr>
<tr><td>Fully associative</td><td>Most flexible</td><td>Every tag must be compared, so it is expensive</td></tr>
<tr><td>Set associative</td><td>A balance of both</td><td>Compares one tag per way</td></tr>
</table></div>
<h3>Splitting an address</h3>
<p>Read the fields from the right:</p>
<ul>
<li><b>Word</b> (offset): which byte inside the line. Bits = log2(line size).</li>
<li><b>Line</b> or <b>set</b>: where to look. Bits = log2(number of lines or sets).</li>
<li><b>Tag</b>: all the bits that are left.</li>
</ul>
<p><b>Example from the slides.</b> The address has 24 bits, a line holds 4 bytes, and the cache has 2<sup>14</sup> = 16,384 lines (64 KB).</p>
<div class="scroll"><table>
<tr><th>Mapping</th><th>Tag</th><th>Line or set</th><th>Word</th></tr>
<tr><td>Direct</td><td>8</td><td>14</td><td>2</td></tr>
<tr><td>2-way (8,192 sets)</td><td>9</td><td>13</td><td>2</td></tr>
<tr><td>Fully associative</td><td>22</td><td>none</td><td>2</td></tr>
</table></div>
<p>So the direct mapped split is <mark class="n">8 / 14 / 2</mark>. The address FFFFFCh has tag FFh, line 3FFFh, word 0.</p>
<div class="note trap"><b>Trap.</b> For set associative, divide by the number of <mark class="t">sets, not lines</mark>. More ways means fewer sets, so the set field gets shorter and the tag gets longer.</div>
<p class="soft">One slide says the 2 word bits pick a 16-bit word. With a 4-byte line and byte addresses, 2 bits pick one of 4 bytes.</p>` },

    { id: "policies", title: "Replacement and write policies", html: `
<h3>Which line leaves when the set is full?</h3>
<div class="scroll"><table>
<tr><th>Policy</th><th>The line that leaves</th></tr>
<tr><td>LRU, least recently used</td><td>The one <mark class="k">not used for the longest time</mark></td></tr>
<tr><td>FIFO, first in first out</td><td>The one <mark class="k">loaded first</mark>, even if it was used a moment ago</td></tr>
<tr><td>LFU, least frequently used</td><td>The one with the <mark class="k">fewest hits</mark></td></tr>
<tr><td>Random</td><td>Any one</td></tr>
</table></div>
<p>A direct mapped cache needs <mark class="k">no replacement policy</mark>. Each block has only one possible line.</p>
<p><b>Example.</b> A set has two lines. The requests are blocks 0, 4, 0, 8, and all of them map to this set. When 8 arrives, LRU removes <mark class="n">block 4</mark>, because 0 was used more recently. FIFO removes block 0, because it was loaded first.</p>
<h3>What happens on a write?</h3>
<div class="scroll"><table>
<tr><th>Policy</th><th>Where the write goes</th><th>Good</th><th>Bad</th></tr>
<tr><td><mark class="k">Write through</mark></td><td>Cache and main memory, every time</td><td>Memory is always up to date</td><td>Slow writes, more bus traffic</td></tr>
<tr><td><mark class="k">Write back</mark></td><td>Cache only. An update (dirty) bit is set. Memory is written when the line leaves</td><td>Fast writes, less traffic</td><td>Memory can hold old data. Harder with several CPUs</td></tr>
<tr><td><mark class="k">Write around</mark></td><td>Main memory only. The cache loads the data if it is read later</td><td>Data that is rarely read does not fill the cache</td><td>The next read misses</td></tr>
</table></div>
<p><b>Example.</b> A program changes the same counter 100 times, then its line is replaced. Write through writes memory 100 times. Write back writes it once.</p>
<div class="note trap"><b>Trap.</b> LRU and FIFO are replacement policies. Write back and write through are write policies. A line with a clean dirty bit is <mark class="t">not written to memory</mark> when it leaves.</div>` },

    { id: "virtual", title: "Virtual memory", html: `
<p><b>Virtual memory</b> lets a program use <mark class="k">more addresses than the RAM has</mark>. The program sees virtual addresses. The hardware and the operating system turn them into physical ones.</p>
<ul>
<li>A <b>page</b> is a <mark class="k">fixed-size</mark> block of addresses, often 4 KB. A <b>frame</b> is a place for one page in RAM.</li>
<li>The <b>page table</b> tells which frame holds each page. Each <mark class="k">process</mark> has its own table.</li>
<li>When RAM is short, the operating system copies pages that were not used recently to a <mark class="k">page file</mark> on disk.</li>
<li>A <b>page fault</b> happens when the program needs a page that is not in RAM. The operating system loads it and the instruction runs again.</li>
</ul>
<p>One entry of the table (a PTE, about 4 bytes in the slides) holds the physical page number, permissions, a dirty bit, and information about recent use for LRU.</p>
<h3>Worked example: translate an address</h3>
<p>The page size is 4,096 bytes. The page table says page 2 is in frame 5. Translate virtual address 8,200.</p>
<ol>
<li>Page number = 8,200 / 4,096 = 2, remainder 8. So page 2, offset 8.</li>
<li>Page 2 is in frame 5.</li>
<li>Physical address = 5 × 4,096 + 8 = <mark class="n">20,488</mark>.</li>
</ol>
<p>Only the page number changes. The <mark class="k">offset</mark> stays the same. With 4 KB pages the offset has 12 bits, because 2<sup>12</sup> = 4,096. A 32-bit address has 32 − 12 = <mark class="n">20 bits</mark> left for the page number.</p>
<div class="note trap"><b>Trap.</b> Virtual memory makes memory look <mark class="t">larger, not faster</mark>. A page fault is very slow, because the disk is far slower than RAM.</div>` }
  ],
  cheat: [
    "Access methods: sequential = <b>tape</b>, direct = <b>disk</b>, random = <b>RAM</b>, associative = <b>cache</b>.",
    "Cycle time = access time + recovery time. RAM transfer rate = 1 / cycle time.",
    "<mark class=\"n\">T<sub>N</sub> = T<sub>A</sub> + N / R</mark>. N is in bits. Multiply bytes by 8.",
    "Down the hierarchy: cheaper per bit, larger, slower, used less often.",
    "Temporal locality: <b>same item again</b>. Spatial locality: <b>a neighbour next</b>.",
    "<mark class=\"n\">T<sub>A</sub> = h × M1 + (1 − h)(M1 + M2)</mark>, which equals M1 + (1 − h) × M2.",
    "Local hit rate = hits at the level / requests that reach the level. 150 / 200 = 75%.",
    "DRAM: capacitor, <b>refresh</b>, cheap, <b>main memory</b>. SRAM: flip-flop, no refresh, fast, <b>cache</b>. Both are volatile.",
    "PROM: written once. EPROM: erased by UV light. EEPROM: erased electrically.",
    "Lines = cache size / line size. Direct: <b>block mod lines</b>. Set associative: <b>block mod sets</b>.",
    "Address, right to left: word = log2(line size), line or set = log2(count), tag = the rest. Slides: 8 / 14 / 2.",
    "Write through: <b>cache and memory every time</b>. Write back: memory only when <b>a dirty line leaves</b>. Write around: memory only."
  ],
  cards: [
    ["Name the four access methods and one example of each.", "Sequential (tape), direct (disk), random (RAM), associative (cache)."],
    ["How does associative access find data?", "It compares part of the stored contents, such as a tag, with what is wanted. No address search is needed."],
    ["What is the unit of transfer for internal and external memory?", "Internal: a word, set by the data bus. External: a block, much larger than a word."],
    ["Access time or cycle time: which is longer, and why?", "Cycle time. It adds the recovery time needed before the next access."],
    ["State the formula for reading N bits from non-random memory.", "T<sub>N</sub> = T<sub>A</sub> + N / R, with N in bits and R in bits per second."],
    ["What four things change as you go down the memory hierarchy?", "Cost per bit falls, capacity grows, access time grows, and the CPU uses the level less often."],
    ["What is temporal locality?", "An item used now will probably be used again soon, such as a loop counter."],
    ["What is spatial locality?", "Items near a used address will probably be used soon, such as the next array element."],
    ["L2 receives 200 requests and serves 150. What is its local hit rate?", "75%. Requests that L1 already served are not counted."],
    ["State the two-level effective access time formula.", "T<sub>A</sub> = h × M1 + (1 − h)(M1 + M2). The short form is M1 + (1 − h) × M2."],
    ["Why does a miss cost M1 + M2 and not only M2?", "The first level is checked before the CPU goes to the second, so both times are paid."],
    ["What is the hit rate of the lowest level in the hierarchy?", "100%. Every request that reaches it is answered there."],
    ["Why must DRAM be refreshed?", "Each bit is charge in a capacitor, and the charge leaks away."],
    ["Where are SRAM and DRAM used?", "SRAM in cache, because it is fast. DRAM in main memory, because it is dense and cheap."],
    ["How are EPROM and EEPROM erased?", "EPROM with ultraviolet light. EEPROM electrically, without removing it."],
    ["A cache has 8,192 bytes and 64-byte lines. How many lines?", "8,192 / 64 = 128 lines."],
    ["In an 8-line direct mapped cache, where does block 12 go?", "Line 4, because 12 mod 8 = 4."],
    ["In an 8-line 2-way cache, where does block 12 go?", "Set 0, in either line. There are 4 sets and 12 mod 4 = 0."],
    ["What is the tag for?", "Many blocks share a line. The tag tells which of them is there now."],
    ["Split a 24-bit address for 2<sup>14</sup> lines of 4 bytes, direct mapped.", "Tag 8, line 14, word 2."],
    ["Which mapping needs no replacement policy?", "Direct mapping. Each block has only one possible line."],
    ["What is the difference between LRU and FIFO?", "LRU removes the line not used for the longest time. FIFO removes the line loaded first, even if it was just used."],
    ["When does write back write to main memory?", "When a changed line (dirty bit set) is replaced."],
    ["What does write around do?", "It writes to main memory only and skips the cache. The data enters the cache if it is read later."],
    ["What does a page table do?", "It gives the physical frame for each virtual page. Each process has its own table."],
    ["What is a page file?", "An area on disk that holds pages the operating system moved out of RAM."]
  ],
  quiz: [
    { q: "A backup tape must pass over every earlier record before it reaches the one you want. Which access method is this?",
      c: ["Direct", "Sequential", "Random", "Associative"], a: 1,
      why: "Sequential access starts at the beginning and reads in order. The time depends on where the record is.",
      not: ["Direct access jumps near the block first, as a disk does.", "", "Random access goes to any address in the same time.", "Associative access compares contents, as a cache does with tags."] },
    { q: "A RAM chip has an access time of 60 ns and needs 40 ns to recover. What are its cycle time and its highest access rate?",
      c: ["60 ns and about 16.7 million per second", "40 ns and 25 million per second", "20 ns and 50 million per second", "100 ns and 10 million per second"], a: 3,
      why: "Cycle time = 60 + 40 = 100 ns. The rate is 1 / 100 ns = 10 million accesses per second.",
      not: ["This leaves out the recovery time.", "This uses only the recovery time.", "The two times are added, not subtracted.", ""] },
    { q: "A disk has an average access time of 8 ms and a transfer rate of 10 Mbps. How long does it take to read 20,000 bits?",
      c: ["10 ms", "2 ms", "8.002 ms", "28 ms"], a: 0,
      why: "N / R = 20,000 / 10,000,000 = 0.002 s = 2 ms. T<sub>N</sub> = 8 + 2 = 10 ms.",
      not: ["", "This is only the transfer part. The access time is missing.", "This adds 0.002 seconds as if it were milliseconds.", "This treats the transfer as 20 ms. Check the powers of ten."] },
    { q: "You move down the memory hierarchy, from cache toward tape. Which of these decreases?",
      c: ["Total capacity", "Average access time", "How often the CPU uses the level", "Distance from the processor"], a: 2,
      why: "Lower levels serve only the requests that the levels above could not, so the CPU uses them less.",
      not: ["Lower levels are larger.", "Lower levels are slower, so the time grows.", "", "Lower levels are farther from the processor."] },
    { q: "A cache has a hit rate of 90% and an access time of 5 ns. Main memory takes 60 ns and is read only after a miss. What is the effective access time?",
      c: ["10.5 ns", "11 ns", "32.5 ns", "6 ns"], a: 1,
      why: "0.9 × 5 + 0.1 × (5 + 60) = 4.5 + 6.5 = 11 ns. The short form agrees: 5 + 0.1 × 60 = 11 ns.",
      not: ["This uses 60 for a miss. The 5 ns check of the cache also counts.", "", "This is the plain average of 5 and 60 and ignores the hit rate.", "This is only the part that main memory adds."] },
    { q: "L1 receives 2,000 requests and serves 1,700. L2 serves 240 of the rest. What is the hit rate of L2?",
      c: ["12%", "14%", "85%", "80%"], a: 3,
      why: "L2 sees 2,000 − 1,700 = 300 requests. 240 / 300 = 80%.",
      not: ["This divides by all 2,000 requests. L2 never sees most of them.", "This divides by the 1,700 hits of L1.", "This is the hit rate of L1.", ""] },
    { q: "A loop reads the same counter variable again and again, so it stays in the cache. Which idea explains this?",
      c: ["Temporal locality", "Spatial locality", "Associative access", "Write around"], a: 0,
      why: "Temporal locality says that an item used now will probably be used again soon.",
      not: ["", "Spatial locality is about neighbours, such as the next array element.", "Associative access is how a tag is found, not why data is reused.", "Write around is a rule for writes that skip the cache."] },
    { q: "Why does DRAM need refresh circuits while SRAM does not?",
      c: ["DRAM is switched off between reads", "DRAM flip-flops change state by themselves", "The charge in DRAM capacitors leaks away", "DRAM is non-volatile and SRAM is volatile"], a: 2,
      why: "A DRAM bit is a small charge. It fades, so it must be read and written back regularly. An SRAM bit is held by a switch circuit while power is on.",
      not: ["Its power stays on. The charge leaks even so.", "Flip-flops belong to SRAM, and they are stable.", "", "Both are volatile."] },
    { q: "A device must update its firmware many times without removing the chip. Which ROM type fits?",
      c: ["Mask ROM", "EEPROM", "PROM", "EPROM"], a: 1,
      why: "EEPROM is erased and written electrically while it stays in the circuit.",
      not: ["Mask ROM is fixed during manufacture.", "", "PROM can be written only once.", "EPROM needs ultraviolet light, so the chip usually has to come out."] },
    { q: "How many lines does a 32 KB cache with 64-byte lines have?",
      c: ["128", "256", "2,048", "512"], a: 3,
      why: "32 KB = 32,768 bytes. 32,768 / 64 = 512 lines.",
      not: ["128 lines of 64 bytes is only 8 KB.", "256 lines of 64 bytes is 16 KB.", "This would be right for 16-byte lines.", ""] },
    { q: "Where does block 29 go in a direct mapped cache with 16 lines?",
      c: ["Line 13", "Line 1", "Line 5", "Any line"], a: 0,
      why: "Line = 29 mod 16 = 13, because 29 = 1 × 16 + 13.",
      not: ["", "1 is the quotient. It becomes the tag.", "This is 29 mod 8. The cache has 16 lines.", "Any line would be correct for a fully associative cache."] },
    { q: "The 16-line cache is now 4-way set associative. Which set does block 29 use?",
      c: ["Set 13", "Set 5", "Set 1", "Set 7"], a: 2,
      why: "Sets = 16 / 4 = 4. 29 mod 4 = 1, so block 29 may go in any of the 4 lines of set 1.",
      not: ["This is 29 mod 16. Use the number of sets, not lines.", "This is 29 mod 8, which would be right for a 2-way cache.", "", "This is the quotient 29 / 4, which is the tag."] },
    { q: "Addresses have 32 bits. A direct mapped cache has 1,024 lines of 16 bytes. What are the tag, line and word widths?",
      c: ["22, 6 and 4 bits", "18, 10 and 4 bits", "18, 4 and 10 bits", "28, 0 and 4 bits"], a: 1,
      why: "16 = 2<sup>4</sup> gives 4 word bits. 1,024 = 2<sup>10</sup> gives 10 line bits. The tag is 32 − 10 − 4 = 18.",
      not: ["6 line bits can name only 64 lines.", "", "The line and word widths are swapped.", "This is the split for a fully associative cache."] },
    { q: "The same cache is changed to fully associative. What happens to the tag?",
      c: ["It shrinks to 4 bits, the size of the word field", "It stays the same, because the cache size did not change", "It disappears, because a block may use any line", "It grows, because there is no line field"], a: 3,
      why: "With no line field, the tag must hold all bits except the word bits: 32 − 4 = 28.",
      not: ["The word field and the tag are separate fields.", "The size is the same, but the line bits now belong to the tag.", "The tag matters more here, because it is the only way to find the block.", ""] },
    { q: "A 2-way set receives blocks 4, 8, 4, 12 in this order. All of them map to this set, and the policy is LRU. Which block leaves when 12 arrives?",
      c: ["Block 8", "Block 4", "Block 12", "No block leaves"], a: 0,
      why: "Block 4 was used again after block 8. So block 8 is the least recently used one.",
      not: ["", "This is the FIFO answer. Block 4 was loaded first but used again later.", "Block 12 is the one being loaded.", "The set has two lines, and both are full."] },
    { q: "Which replacement policy does a direct mapped cache use when the needed line is occupied?",
      c: ["LRU", "FIFO", "None, there is no choice", "Random"], a: 2,
      why: "Each block can go in only one line. The block that is there must leave.",
      not: ["LRU needs at least two candidates to compare.", "FIFO needs at least two candidates to compare.", "", "A random pick also needs more than one candidate."] },
    { q: "With write back, a program changes the same cache line 50 times. Then the line is replaced. How many times is main memory written?",
      c: ["50", "1", "0", "51"], a: 1,
      why: "All 50 changes stay in the cache and set the dirty bit. Memory is written once, when the line leaves.",
      not: ["This is write through, where every write goes to memory.", "", "The changes would be lost if memory was never written.", "This counts every write and the final one, as if both policies were used."] },
    { q: "A program writes a large log once and almost never reads it. Which write policy keeps the log from filling the cache?",
      c: ["Write back", "Write through", "Least recently used", "Write around"], a: 3,
      why: "Write around sends the data to main memory only. The cache keeps room for data that is read often.",
      not: ["Write back puts the data in the cache first.", "Write through writes to the cache as well as to memory.", "LRU is a replacement policy, not a write policy.", ""] },
    { q: "Pages are 4,096 bytes. Which page and offset does virtual address 12,300 have?",
      c: ["Page 3, offset 12", "Page 12, offset 300", "Page 3, offset 4,096", "Page 4, offset 12"], a: 0,
      why: "3 × 4,096 = 12,288. The remainder is 12,300 − 12,288 = 12.",
      not: ["", "This splits the decimal digits. You must divide by the page size.", "An offset is always smaller than the page size.", "Page numbers start at 0, and 4 × 4,096 = 16,384 is already past the address."] },
    { q: "RAM is nearly full, and the operating system moves unused pages to the page file. Where is the page file?",
      c: ["In the cache", "In ROM", "On the disk", "In CPU registers"], a: 2,
      why: "The page file is an area of the disk that holds pages which do not fit in RAM.",
      not: ["The cache is far smaller than RAM, so it cannot hold the overflow.", "ROM cannot be rewritten in normal use.", "", "Registers hold only a few words."] },
    { q: "An 8-line direct mapped cache starts empty. The CPU reads blocks 0, 8, 0, 8, 0, 8. What is the hit rate?",
      c: ["100%", "0%", "50%", "67%"], a: 1,
      why: "0 mod 8 = 0 and 8 mod 8 = 0, so the blocks push each other out every time. A 2-way cache would keep both and hit 4 of 6.",
      not: ["The first use of a block always misses in an empty cache.", "", "This would need every second request to hit, but each block was just pushed out.", "4 of 6 is the result for a 2-way cache."] },
    { q: "L1 takes 1 ns and hits 90% of the time. A miss adds 100 ns. Which change lowers the average access time the most?",
      c: ["Cut the L1 time to 0.5 ns", "Cut the miss time to 80 ns", "Cut both times by 10%", "Raise the hit rate to 95%"], a: 3,
      why: "Now the average is 1 + 0.1 × 100 = 11 ns. With a 95% hit rate it is 1 + 0.05 × 100 = 6 ns, because half of the misses disappear.",
      not: ["0.5 + 10 = 10.5 ns. The misses still cost the most.", "1 + 0.1 × 80 = 9 ns, better but not the best.", "0.9 + 9 = 9.9 ns.", ""] },
    { q: "How does associative access find a word?",
      c: ["By comparing part of its contents", "By counting blocks from the start", "By moving a head near the block", "By decoding its unique address"], a: 0,
      why: "An associative memory compares a field, such as the tag, with the stored entries. The match shows where the word is.",
      not: ["", "This is sequential access.", "This is direct access.", "This is random access."] },
    { q: "Two processes both use virtual page 5. How can they work without sharing data?",
      c: ["The CPU gives them the same frame at different times", "The second process gets an address error", "Each process has its own page table", "They share one page table entry with a dirty bit"], a: 2,
      why: "Each process has its own page table, so page 5 can point to a different frame in each one.",
      not: ["Sharing a frame would mix their data.", "Both may use the same virtual page numbers freely.", "", "One shared entry would send both to the same frame."] }
  ],
  ps: [],
  refs: [
    ["Operating Systems: Three Easy Pieces, chapter 18, Introduction to paging, Arpaci-Dusseau", "https://pages.cs.wisc.edu/~remzi/OSTEP/vm-paging.pdf"],
    ["Dive into Systems, chapter 11: CPU caches, Matthews, Newhall and Webb", "https://diveintosystems.org/book/C11-MemHierarchy/caching.html"],
    ["Dive into Systems, chapter 11: The memory hierarchy", "https://diveintosystems.org/book/C11-MemHierarchy/mem_hierarchy.html"],
    ["Cache memory notes, Cornell University", "https://www.cs.cornell.edu/~tomf/notes/cps104/cache"],
    ["Average memory access time, Wikipedia", "https://en.wikipedia.org/wiki/Average_memory_access_time"],
    ["Cache (computing): write policies, Wikipedia", "https://en.wikipedia.org/wiki/Cache_(computing)"],
    ["Dynamic random-access memory, Wikipedia", "https://en.wikipedia.org/wiki/Dynamic_random-access_memory"],
    ["Read-only memory, Wikipedia", "https://en.wikipedia.org/wiki/Read-only_memory"],
    ["Locality of reference, Wikipedia", "https://en.wikipedia.org/wiki/Locality_of_reference"],
    ["Memory paging, Wikipedia", "https://en.wikipedia.org/wiki/Memory_paging"]
  ]
});

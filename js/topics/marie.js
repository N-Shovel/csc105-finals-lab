/* Topic 2: MARIE architecture and programming. */
(() => {
  const BUS = ["Main memory", "MAR", "PC", "MBR", "AC", "InREG", "OutREG", "IR"];
  const datapath = `<div class="scroll"><svg viewBox="0 0 340 326" width="400" role="img" aria-label="MARIE datapath: eight units share one 16-bit bus. 0 main memory, 1 MAR, 2 PC, 3 MBR, 4 AC, 5 InREG, 6 OutREG, 7 IR.">
    <rect x="8" y="8" width="14" height="296" fill="none" stroke="currentColor" stroke-width="2"/>
    ${BUS.map((name, i) => `<path d="M22 ${26 + i * 38} H70" stroke="currentColor" stroke-width="2"/><text x="42" y="${21 + i * 38}">${i}</text>
    <rect x="70" y="${10 + i * 38}" width="120" height="30" fill="none" stroke="currentColor" stroke-width="1.5"/><text x="80" y="${30 + i * 38}">${name}</text>`).join("")}
    <rect x="258" y="142" width="62" height="30" fill="none" stroke="currentColor" stroke-width="2"/><text x="274" y="162">ALU</text>
    <path d="M190 64 H214 V26 H198 M204 21 l-8 5 l8 5" fill="none" stroke="currentColor" stroke-width="1.5"/><text x="220" y="48">address lines</text>
    <path d="M190 134 H288 V140" fill="none" stroke="currentColor" stroke-width="1.5"/>
    <path d="M190 172 H288 V172" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M212 134 V166 H198 M204 161 l-8 5 l8 5" fill="none" stroke="currentColor" stroke-width="1.5"/>
    <text x="6" y="322">16-bit bus</text></svg></div>`;

  const TRACE = "Line 1  Load x\nLine 2  Store y\nLine 3  Add x\nLine 4  Subt y\nLine 5  Input\nLine 6  Store z\nLine 7  Output\nLine 8  Skipcond 000\nLine 9  Halt\n\nStart: AC = 10, x = 2, y = 10, z = 0.  Input: -2";

  CSC.topic({
    id: "marie", n: 2, title: "MARIE architecture and programming", short: "MARIE",
    source: "Chapter 7 handout and video",
    intro: "MARIE is a tiny computer made for learning: one working register, 4,096 words of memory and a handful of instructions. The exam gives you short programs and asks what is in AC and memory after each line, so tracing is the skill to practise.",

    sections: [
      { id: "what", title: "What MARIE is", html: `
<p>MARIE stands for <mark class="k">Machine Architecture that is Really Intuitive and Educational</mark>. It is a model computer from a textbook, not a chip you can buy. It has three parts that work together: a CPU, main memory, and input/output.</p>
<p>MARIE is a <b>stored-program</b> computer. This means <mark class="k">instructions and data</mark> sit in the same memory. Nothing marks a word as "code" or "number". The CPU runs whatever word it is told to fetch.</p>
<h3>The sizes to memorise</h3>
<div class="scroll"><table>
<tr><th>Item</th><th>Size</th><th>Why</th></tr>
<tr><td>Word, and also one instruction</td><td><mark class="n">16 bits</mark></td><td>One memory address holds one whole word (word-addressable).</td></tr>
<tr><td>Address</td><td><mark class="n">12 bits</mark></td><td>The address field of an instruction is 12 bits.</td></tr>
<tr><td>Memory</td><td><mark class="n">4,096 words</mark> (4K)</td><td>2<sup>12</sup> = 4,096, addresses 000 to FFF hex.</td></tr>
<tr><td>Signed data range</td><td>-32,768 to 32,767</td><td>16-bit two's complement.</td></tr>
</table></div>
<div class="note calc"><b>Worked example.</b> How many bytes is the memory? 4,096 words &times; 2 bytes per word = 8,192 bytes. But MARIE counts in words, so the number of addresses is still 4,096.</div>
<div class="note trap"><b>Trap.</b> The number of locations comes from the 12 address bits, not from the word size. The answer 2<sup>16</sup> = 65,536 is <mark class="t">the wrong power</mark>, because 4 of the 16 bits are the opcode.</div>` },

      { id: "registers", title: "Registers and the bus", html: `
<p>A <b>register</b> is a small, fast storage place inside the CPU. MARIE has seven, and each one has one job.</p>
<div class="scroll"><table>
<tr><th>Register</th><th>Bits</th><th>What it holds</th></tr>
<tr><td>AC, accumulator</td><td>16</td><td>The <mark class="k">working value</mark>: operands and results of arithmetic.</td></tr>
<tr><td>PC, program counter</td><td>12</td><td>The <mark class="k">address of the next instruction</mark>.</td></tr>
<tr><td>IR, instruction register</td><td>16</td><td>The <mark class="k">instruction being decoded and executed now</mark>.</td></tr>
<tr><td>MAR, memory address register</td><td>12</td><td>The <mark class="k">address</mark> memory is asked to read or write.</td></tr>
<tr><td>MBR, memory buffer register</td><td>16</td><td>The <mark class="k">word</mark> that was just read, or is about to be written.</td></tr>
<tr><td>InREG and OutREG</td><td>8</td><td>A value coming from the keyboard, or going to the display.</td></tr>
</table></div>
<p>Look at the sizes. PC and MAR hold addresses, so they need only 12 bits. AC, IR and MBR hold whole words, so they need 16.</p>
<div class="note trap"><b>Trap: PC or IR?</b> PC has <i>where</i> the next instruction is. IR has <i>what</i> the current instruction is. The same pair exists for memory: MAR is <mark class="t">where</mark>, MBR is <mark class="t">what</mark>.</div>
<h3>One bus joins everything</h3>
<p>Data moves between units on one shared <mark class="n">16-bit</mark> bus. Each unit has a connection number, and only one transfer can use the bus at a time.</p>
${datapath}
<p>There are also short private paths. MAR drives the memory address lines directly. MBR connects straight to AC and to the ALU (arithmetic logic unit), so an addition does not need the bus twice.</p>
<p class="soft">The handout model draws InREG and OutREG as 8 bits. Simulators show the full 16-bit value, so -2 appears as FFFE.</p>` },

      { id: "cycle", title: "Fetch, decode, execute", html: `
<p>MARIE repeats the same cycle for every instruction until it meets Halt. We write each small transfer with an arrow. The arrow points to the place that changes.</p>
<ol>
<li><b>Fetch.</b> <code>MAR &larr; PC</code>, then <code>MBR &larr; M[MAR]</code>, then <code>IR &larr; MBR</code>. The path is <mark class="k">PC, MAR, memory, MBR, IR</mark>. Then <mark class="n">PC &larr; PC + 1</mark>.</li>
<li><b>Decode.</b> The control unit looks at the top 4 bits of IR to find the operation.</li>
<li><b>Execute.</b> The transfers of that instruction happen. They may read memory again to get an operand.</li>
</ol>
<p>PC moves on <mark class="t">during the fetch, before the instruction executes</mark>. This explains two things later: JnS saves the address <i>after</i> the call, and a skip adds just one more to PC.</p>
<h3>Worked example: Load 106 stored at address 100</h3>
<p>The word at 100 is <code>1106</code>. The word at 106 is <code>000A</code>, which is 10.</p>
<div class="scroll"><table>
<tr><th>Transfer</th><th>PC</th><th>MAR</th><th>MBR</th><th>IR</th><th>AC</th></tr>
<tr><td><code>MAR &larr; PC</code></td><td>100</td><td><b>100</b></td><td></td><td></td><td></td></tr>
<tr><td><code>MBR &larr; M[MAR]</code></td><td>100</td><td>100</td><td><b>1106</b></td><td></td><td></td></tr>
<tr><td><code>IR &larr; MBR</code></td><td>100</td><td>100</td><td>1106</td><td><b>1106</b></td><td></td></tr>
<tr><td><code>PC &larr; PC + 1</code></td><td><b>101</b></td><td>100</td><td>1106</td><td>1106</td><td></td></tr>
<tr><td><code>MAR &larr; IR[11&ndash;0]</code></td><td>101</td><td><b>106</b></td><td>1106</td><td>1106</td><td></td></tr>
<tr><td><code>MBR &larr; M[MAR]</code></td><td>101</td><td>106</td><td><b>000A</b></td><td>1106</td><td></td></tr>
<tr><td><code>AC &larr; MBR</code></td><td>101</td><td>106</td><td>000A</td><td>1106</td><td><b>000A</b></td></tr>
</table></div>
<p>So Load reads memory twice in total: once for the instruction and <mark class="n">once</mark> for the operand. The textbook shortens the fetch to <code>IR &larr; M[MAR]</code>, but the class path through MBR is the one to answer with.</p>` },

      { id: "instructions", title: "Instruction format and the opcode table", html: `
<p>Every instruction is one 16-bit word. Bits 15 to 12 are the <mark class="k">opcode</mark>, which says what to do. Bits 11 to 0 are the <mark class="k">address field</mark>, which says where. One hex digit is 4 bits, so you can read a word quickly: <mark class="n">first digit = opcode, last three digits = address</mark>.</p>
<div class="note calc"><b>Worked example.</b> Decode <code>3120</code>. Opcode 3 is Add. The address is 120 hex. So AC becomes AC + M[120]. To encode Store 106, put 2 in front of 106: <code>2106</code>.</div>
<div class="scroll"><table>
<tr><th>Hex</th><th>Instruction</th><th>Effect</th><th>Changes</th></tr>
<tr><td>0</td><td>JnS X</td><td>M[X] &larr; return address, then go to X + 1</td><td>memory, PC, AC</td></tr>
<tr><td><mark class="n">1</mark></td><td>Load X</td><td>AC &larr; M[X]</td><td>AC</td></tr>
<tr><td><mark class="n">2</mark></td><td>Store X</td><td>M[X] &larr; AC</td><td>memory</td></tr>
<tr><td>3</td><td>Add X</td><td>AC &larr; AC + M[X]</td><td>AC</td></tr>
<tr><td>4</td><td>Subt X</td><td>AC &larr; AC - M[X]</td><td>AC</td></tr>
<tr><td>5</td><td>Input</td><td>AC &larr; typed value</td><td>AC</td></tr>
<tr><td>6</td><td>Output</td><td>display &larr; AC</td><td>display only</td></tr>
<tr><td>7</td><td>Halt</td><td>Stop the program</td><td>nothing</td></tr>
<tr><td><mark class="n">8</mark></td><td>Skipcond C</td><td>Skip the next instruction if the test on AC is true</td><td>PC, maybe</td></tr>
<tr><td>9</td><td>Jump X</td><td>PC &larr; X</td><td>PC</td></tr>
<tr><td>A</td><td>Clear</td><td>AC &larr; 0</td><td>AC</td></tr>
<tr><td>B</td><td>AddI X</td><td>AC &larr; AC + M[M[X]]</td><td>AC</td></tr>
<tr><td>C</td><td>JumpI X</td><td>PC &larr; M[X]</td><td>PC</td></tr>
<tr><td>D</td><td>LoadI X</td><td>AC &larr; M[M[X]]</td><td>AC</td></tr>
</table></div>
<p>The textbook also has StoreI (opcode E), which stores through a pointer. It is not in the class handout.</p>
<div class="note trap"><b>Trap: there is no I bit in MARIE.</b> The lecture video shows an instruction format with a separate "I bit" that turns indirect addressing on. That picture belongs to a different textbook computer. MARIE has <mark class="t">a 4-bit opcode and no I bit</mark>. It uses separate opcodes for indirect work: Add is 3 but AddI is B, Load is 1 but LoadI is D, Jump is 9 but JumpI is C.</div>
<p>A <b>mnemonic</b> is the short name, such as Load. The assembler turns each mnemonic line into exactly one machine word.</p>` },

      { id: "trace", title: "Tracing a program line by line", lab: "marie-sim", html: `
<p>Make a table with one column for AC and one for each variable. Fill in one row per instruction. Change <b>only</b> what the instruction changes, and copy the rest down.</p>
<ul>
<li>Load, Add, Subt, Input: only <mark class="k">AC</mark> changes.</li>
<li>Store: only <mark class="k">memory</mark> changes. AC keeps its value.</li>
<li>Output, Skipcond, Halt: <mark class="k">AC and memory stay the same</mark>.</li>
</ul>
<h3>Problem-set trace (I-11 to I-20)</h3>
<p>Start with AC = 10, x = 2, y = 10, z = 0. The input is -2.</p>
<div class="scroll"><table>
<tr><th>Line</th><th>Instruction</th><th>AC</th><th>x</th><th>y</th><th>z</th><th>Reason</th></tr>
<tr><td>1</td><td>Load x</td><td><b>2</b></td><td>2</td><td>10</td><td>0</td><td>The old 10 in AC is replaced.</td></tr>
<tr><td>2</td><td>Store y</td><td>2</td><td>2</td><td><b>2</b></td><td>0</td><td>AC is copied into y.</td></tr>
<tr><td>3</td><td>Add x</td><td><b>4</b></td><td>2</td><td>2</td><td>0</td><td>2 + 2. The sum goes to AC, not to x.</td></tr>
<tr><td>4</td><td>Subt y</td><td><b>2</b></td><td>2</td><td>2</td><td>0</td><td>4 - 2. Use the new y.</td></tr>
<tr><td>5</td><td>Input</td><td><b>-2</b></td><td>2</td><td>2</td><td>0</td><td>The typed value replaces AC.</td></tr>
<tr><td>6</td><td>Store z</td><td>-2</td><td>2</td><td>2</td><td><b>-2</b></td><td>AC is copied into z.</td></tr>
<tr><td>7</td><td>Output</td><td>-2</td><td>2</td><td>2</td><td>-2</td><td>The display shows -2.</td></tr>
<tr><td>8</td><td>Skipcond 000</td><td>-2</td><td>2</td><td>2</td><td>-2</td><td>AC &lt; 0 is true, so only PC changes.</td></tr>
<tr><td>9</td><td>Halt</td><td>-2</td><td>2</td><td>2</td><td>-2</td><td>No values change.</td></tr>
</table></div>
<div class="note trap"><b>What really happens at lines 8 and 9.</b> AC is -2, so Skipcond 000 is true and <mark class="t">the Halt on line 9 is skipped</mark>. The examiner asks only for AC, x, y and z, and neither line changes them, so the answer is the same for both: AC = -2, x = 2, y = 2, z = -2. On a real MARIE the CPU would continue past line 9 and run the data words as instructions. Load this program in the simulator below and watch it. A second Halt after line 9 repairs it.</div>
<h3>A + B - C (I-26)</h3>
<p>With A = 10, B = 5, C = 3: Load A gives 10, Add B gives <mark class="n">15</mark>, Subt C gives <mark class="n">12</mark>, Store D writes 12. At the end AC = 12 and D = 12, because Store <mark class="t">copies</mark> the value and does not empty AC.</p>` },

      { id: "branch", title: "Skipcond, Jump and loops", html: `
<p>Without a branch, instructions run in order. <code>Jump X</code> always goes to X. <code>Skipcond</code> makes a decision: it tests AC, and if the test is true it skips <mark class="n">one</mark> instruction, the next one. If the test is false, the next instruction runs as usual.</p>
<div class="scroll"><table>
<tr><th>Written as</th><th>Bits 11 and 10</th><th>Skips when</th></tr>
<tr><td>Skipcond 000</td><td>00</td><td><mark class="n">AC &lt; 0</mark></td></tr>
<tr><td>Skipcond 400</td><td>01</td><td><mark class="n">AC = 0</mark></td></tr>
<tr><td>Skipcond 800</td><td>10</td><td><mark class="n">AC &gt; 0</mark></td></tr>
</table></div>
<div class="note trap"><b>Trap: 01, 400 and 0100.</b> The CPU checks only two bits, 11 and 10. For "AC = 0" they are 01. Write the full 12-bit field: 0100 0000 0000. In hex that is 400. So 01, 400 and "0100" (just the first hex digit in binary) all describe the same test. The problem set calls 400 "0100 in binary": it shows only the first digit.</div>
<h3>The loop pattern</h3>
<pre>Loop, Load N
      Output
      Subt One
      Store N
      Skipcond 400   / AC = 0? then skip the Jump
      Jump Loop      / not zero yet: go again
      Halt
N,    DEC 3
One,  DEC 1</pre>
<p>Skipcond says when to <b>leave</b>. The Jump after it says where to go if we are not finished. This program prints 3, 2, 1. A real loop needs two things: <mark class="k">a jump back to the top</mark> and <mark class="k">a value that changes and is stored</mark>.</p>
<h3>The problem-set loop that does not loop (I-27)</h3>
<p>N = 3 and ONE = 1. Follow the branch, not the label name.</p>
<ol>
<li>Load N, Store X: X = 3.</li>
<li>LOOP: Load X gives 3. Subt ONE gives 2.</li>
<li>Skipcond 400: AC is 2, not 0, so nothing is skipped.</li>
<li>Jump DONE runs. It goes <b>forward</b>.</li>
<li>DONE: Load X, Store N, Halt. The program ends at the second Halt.</li>
</ol>
<p>LOOP runs <mark class="n">1 time</mark>. No instruction ever jumps back to LOOP. The value 3 in N <mark class="t">looks like a loop count but is not one</mark>.</p>
<h3>Comparing two values</h3>
<p>MARIE cannot compare X and Y directly. Subtract first, then test: <code>Load X</code>, <code>Subt Y</code>, <code>Skipcond 800</code> skips when X &gt; Y.</p>` },

      { id: "addressing", title: "Direct and indirect addressing", lab: "marie-direct-indirect", html: `
<p><b>Direct</b> addressing: the address field gives <mark class="k">the address of the operand</mark>. One read gets the data. <b>Indirect</b> addressing: the address field gives the address of a <mark class="k">pointer</mark>, a word that holds another address. The CPU reads the pointer first, then reads the data.</p>
<div class="scroll"><table>
<tr><th>Instruction</th><th>Operand reads</th><th>Result in AC</th></tr>
<tr><td>Load 120</td><td><mark class="n">1</mark></td><td>the word in 120 itself</td></tr>
<tr><td>LoadI 120</td><td><mark class="n">2</mark></td><td>the word at the address that is stored in 120</td></tr>
</table></div>
<div class="note calc"><b>Worked example.</b> M[120] = 130 hex and M[130] = 42 decimal. <code>Load 120</code> puts 130 hex in AC. <code>LoadI 120</code> puts 42 in AC. If AC is 5, <code>AddI 120</code> gives 5 + 42 = 47.</div>
<p>The mnemonics with the letter I at the end are indirect: <mark class="k">LoadI, AddI, JumpI</mark>. The fetch of the instruction is one more memory read, but it happens for every instruction, so we do not count it here.</p>
<h3>Why pointers: walking through an array</h3>
<p>An array is a row of neighbouring words. Keep its first address in a variable, use LoadI, then add 1 to the pointer. In MARIE each element takes one address, so the step is <mark class="n">1</mark>. (In x86 a 4-byte element needs a step of 4, because x86 memory is counted in bytes.)</p>
<div class="scroll"><table>
<tr><th>Pointer</th><th>LoadI gives</th><th>Then</th></tr>
<tr><td>112</td><td>10</td><td>Load pointer, Add One, Store pointer</td></tr>
<tr><td>113</td><td>20</td><td>the same three lines</td></tr>
<tr><td>114</td><td>30</td><td>Halt</td></tr>
</table></div>
<div class="note trap"><b>Trap.</b> After Add One the new address is only in AC. If you forget <mark class="t">Store</mark>, the pointer in memory does not move and LoadI reads the same element again.</div>
<h3>Subroutines: JnS and JumpI</h3>
<p><code>JnS Double</code> saves the return address in the word labelled Double and starts at the word after it. The subroutine ends with <code>JumpI Double</code>, which puts the saved address back in PC. In the textbook's register transfers JnS also uses AC to work out X + 1, so <mark class="t">the caller's AC value is lost</mark>. Store it before the call.</p>` },

      { id: "simulator", title: "Directives, files and the simulator", html: `
<p>A <b>directive</b> is a message to the assembler. It is not an instruction and the CPU never runs it.</p>
<div class="scroll"><table>
<tr><th>Directive</th><th>Meaning</th></tr>
<tr><td>ORG 100</td><td>Put the first word at address <mark class="n">100 hex</mark>. It must come first. Without it, the program starts at 000.</td></tr>
<tr><td>END</td><td>The source text ends here.</td></tr>
<tr><td>DEC 10</td><td>Fill this word with the decimal value 10.</td></tr>
<tr><td>HEX 10</td><td>Fill this word with hex 10, which is <mark class="n">16</mark> in decimal.</td></tr>
</table></div>
<div class="note trap"><b>Trap: END is not Halt.</b> END speaks to the assembler. <mark class="t">Halt</mark> stops the CPU. Without Halt the CPU continues into the data words and treats them as instructions.</div>
<p>A <b>label</b> is a name for an address, written with a comma after it: <code>Num1, DEC 10</code>. A comment starts with <code>/</code>. The assembler reads the source twice: first to list the labels (the <b>symbol table</b>), then to build the words.</p>
<h3>From source to running program</h3>
<ol>
<li>File &gt; Edit opens the editor. Type the program and save it as <mark class="k">.mas</mark> (MARIE assembly source).</li>
<li>Assemble &gt; Assemble current file. If there are no errors, it creates a <mark class="k">.mex</mark> file (MARIE executable).</li>
<li>In the main window, File &gt; Load opens the .mex file. After every new assembly you must load again.</li>
<li>Set the output format to <mark class="k">Dec</mark>. The default is ASCII, which shows a character and not your number.</li>
<li>Run executes everything. Step runs one instruction at a time. A breakpoint pauses at a chosen line. The symbol map lists every label with its address.</li>
</ol>
<div class="note calc"><b>Worked example from the video.</b> With <code>ORG 100</code> and the lines Load, Add, Store, Output, Halt, the code uses 100 to 104. So Num1 (DEC 10) is at 105, Num2 (DEC 5) at 106 and Sum at 107. The output is 15 in Dec and F in hex.</div>
<p>The assembler also writes a <code>.lst</code> listing and a <code>.map</code> symbol file. You can read them, but the simulator runs only the .mex file.</p>` }
    ],

    cheat: [
      "Word and instruction = <b>16 bits</b>. Address = <b>12 bits</b>. Memory = 2<sup>12</sup> = <b>4,096 words</b>, 000 to FFF.",
      "<b>PC</b> = address of the next instruction. <b>IR</b> = the current instruction. MAR = address used. MBR = word moved. AC = working value.",
      "Fetch path: <b>PC, MAR, memory, MBR, IR</b>. Then PC + 1.",
      "Bus numbers: 0 memory, 1 MAR, 2 PC, 3 MBR, 4 AC, 5 InREG, 6 OutREG, 7 IR.",
      "Opcodes: 0 JnS, 1 Load, 2 Store, 3 Add, 4 Subt, 5 Input, 6 Output, 7 Halt, <b>8 Skipcond</b>, 9 Jump, A Clear, B AddI, C JumpI, <b>D LoadI</b>.",
      "Decode a word: first hex digit = opcode, last three = address. 3120 = Add 120.",
      "Skipcond skips one instruction when: <b>000</b> AC &lt; 0, <b>400</b> AC = 0, <b>800</b> AC &gt; 0.",
      "Store copies AC to memory. <b>AC does not change</b>. Add and Subt change AC, never the variable.",
      "Output, Skipcond and Halt never change AC or memory.",
      "Load X = <b>1</b> operand read. LoadI X = <b>2</b> reads: pointer, then data. No I bit in MARIE.",
      "ORG is hex. DEC and HEX fill data words. END is for the assembler, Halt is for the CPU.",
      "<b>.mas</b> = source you write. <b>.mex</b> = assembled file you load. Set output to Dec."
    ],

    cards: [
      ["What does MARIE stand for?", "Machine Architecture that is Really Intuitive and Educational."],
      ["How wide is a MARIE word, and how wide is an address?", "A word is 16 bits. An address is 12 bits."],
      ["How many words can MARIE address, and what is the last address?", "2<sup>12</sup> = 4,096 words. The last address is FFF hex."],
      ["Which register holds the address of the next instruction?", "PC, the program counter."],
      ["Which register holds the instruction being decoded now?", "IR, the instruction register."],
      ["MAR or MBR: which one holds an address?", "MAR holds the address. MBR holds the word read or written."],
      ["Say the fetch path in order.", "PC to MAR, memory to MBR, MBR to IR. Then PC increases by 1."],
      ["When does PC increase: before or after the instruction executes?", "Before. It increases during the fetch."],
      ["Why are PC and MAR 12 bits but AC 16 bits?", "PC and MAR hold addresses (12 bits). AC holds a full data word (16 bits)."],
      ["Which bus number belongs to main memory, and which to AC?", "Memory is 0 and AC is 4."],
      ["Which bits are the opcode?", "Bits 15 to 12, the first hex digit of the word."],
      ["Decode the word 2106.", "Opcode 2 is Store, address 106. M[106] receives AC."],
      ["What is the word for LoadI 120?", "D120, because LoadI has opcode D."],
      ["What does Store X do to AC?", "Nothing. It copies AC into M[X]."],
      ["Which three instructions never change AC or memory: Output, Skipcond and which other?", "Halt."],
      ["What does Skipcond 000 test?", "AC &lt; 0. If true, the next instruction is skipped."],
      ["What does Skipcond 400 test, and what are its condition bits?", "AC = 0. Bits 11 and 10 are 01, which makes 400 in hex."],
      ["What does Skipcond 800 test?", "AC &gt; 0."],
      ["How do you leave a loop with Skipcond?", "Put Jump Loop right after it. When the test is true, the jump is skipped and the loop ends."],
      ["Direct or indirect: AC gets M[M[X]]?", "Indirect. That is LoadI X."],
      ["How many operand reads does AddI X need?", "Two: first the pointer, then the data."],
      ["How does MARIE mark an indirect instruction?", "With a different opcode, such as AddI = B. There is no I bit."],
      ["What does JnS X store, and where does it go?", "It stores the return address in M[X], then continues at X + 1."],
      ["How does a MARIE subroutine return?", "JumpI X: PC receives the return address saved in M[X]."],
      ["What does ORG 100 mean?", "The first word of the program goes to address 100 hex (256 decimal)."],
      ["What is the difference between .mas and .mex?", ".mas is the source text you write. .mex is the assembled program the simulator loads."],
      ["The output shows a strange character and not 15. Why?", "The output format is ASCII. Change it to Dec."],
      ["What is the difference between END and Halt?", "END tells the assembler the source is finished. Halt stops the CPU while it runs."]
    ],

    quiz: [
      { q: "The word <code>4107</code> is in IR. What will this instruction do?", c: ["Add M[107] to AC", "Store AC in M[107]", "Subtract M[107] from AC", "Jump to address 107"], a: 2,
        why: "The first hex digit is the opcode. 4 is Subt, and the other three digits are the address 107.", not: ["Add has opcode 3, so the word would be 3107.", "Store has opcode 2, so the word would be 2107.", "", "Jump has opcode 9, so the word would be 9107."] },
      { q: "During a fetch, which transfer happens first?", c: ["IR &larr; MBR", "MAR &larr; PC", "MBR &larr; M[MAR]", "AC &larr; MBR"], a: 1,
        why: "Memory needs an address before it can answer. The address comes from PC and goes to MAR.", not: ["IR is filled last, after memory has put the word in MBR.", "", "Memory cannot be read until MAR holds the address.", "AC is not part of a fetch. This transfer belongs to executing Load."] },
      { q: "AC = 7 and M[200] = 3. What are AC and M[200] after <code>Store 200</code>?", c: ["AC = 0, M[200] = 7", "AC = 7, M[200] = 7", "AC = 3, M[200] = 7", "AC = 7, M[200] = 10"], a: 1,
        why: "Store copies AC into memory. The old memory value 3 is lost and AC stays 7.", not: ["Store copies. It does not empty AC.", "", "Store does not swap the two values.", "Store replaces the memory word. It does not add to it."] },
      { q: "What is in AC when this program halts?", code: "Load P\nSubt Q\nStore R\nAdd R\nHalt\nP, DEC 9\nQ, DEC 4\nR, DEC 1", c: ["5", "6", "9", "10"], a: 3,
        why: "9 - 4 = 5. Store makes R = 5. Then Add R gives 5 + 5 = 10.", not: ["This forgets the Add R line.", "This uses the old value of R, which is 1. Store changed R to 5.", "This is only the first Load.", ""] },
      { q: "AC = 0 and the CPU runs <code>Skipcond 800</code>. What happens next?", c: ["The next instruction is skipped because AC is not negative", "The next instruction runs because 0 is not above 0", "The program halts because no condition is true", "AC becomes 1 so that the test is true"], a: 1,
        why: "800 tests AC &gt; 0. Zero fails this test, so nothing is skipped.", not: ["The test is strictly above 0. \"Not negative\" would include zero.", "", "A false test never stops the program. It continues normally.", "Skipcond only looks at AC. It never changes it."] },
      { q: "Suppose a new version of MARIE had 14-bit address fields. How many words could it address directly?", c: ["16,384", "4,096", "65,536", "14,000"], a: 0,
        why: "The number of addresses is 2 to the power of the address bits: 2<sup>14</sup> = 16,384.", not: ["", "That is 2<sup>12</sup>, the normal MARIE with 12-bit addresses.", "That is 2<sup>16</sup>, which uses the word size.", "Bits count powers of 2, not thousands."] },
      { q: "M[0A0] = 0B5 hex, M[0B5] = 12 decimal, and AC = 8. What is AC after <code>AddI 0A0</code>?", c: ["12", "189", "20", "181"], a: 2,
        why: "AddI reads the pointer 0B5 from 0A0, then reads 12 from 0B5. 8 + 12 = 20.", not: ["This is the operand only. AddI also adds the old AC.", "This adds the pointer itself (0B5 hex = 181) to 8. That is what direct Add 0A0 does.", "", "This is the pointer in decimal, not the sum."] },
      { q: "Which pair of registers in MARIE is 12 bits wide?", c: ["AC and MBR", "IR and PC", "MBR and MAR", "PC and MAR"], a: 3,
        why: "Both hold addresses, and a MARIE address is 12 bits.", not: ["Both hold full 16-bit words.", "PC is 12 bits, but IR holds a full 16-bit instruction.", "MAR is 12 bits, but MBR holds a 16-bit word.", ""] },
      { q: "What does this program show on the display?", code: "Load N\nLoop, Output\nSubt One\nSkipcond 000\nJump Loop\nHalt\nN, DEC 2\nOne, DEC 1", c: ["2, 1, 0", "2, 1", "2, 1, 0, -1", "2"], a: 0,
        why: "The loop ends only when AC is below 0. AC is printed as 2, 1 and 0. Then Subt makes -1, the test is true, and the jump is skipped.", not: ["", "This would be right for Skipcond 400, which stops at zero.", "-1 is never printed, because the skip happens before the next Output.", "AC = 1 is not negative after the first pass, so the loop repeats."] },
      { q: "A student writes <code>ORG 20</code>. At which address, in decimal, is the first instruction?", c: ["20", "16", "0", "32"], a: 3,
        why: "ORG takes a hex number. 20 hex = 2 &times; 16 = 32 decimal.", not: ["This reads the number as decimal, but ORG is always hex.", "16 decimal is 10 hex.", "0 is the start only when there is no ORG.", ""] },
      { q: "You changed a <code>.mas</code> file and pressed Run, but the old result appears. What did you forget?", c: ["To set the output to ASCII", "To assemble and load the new .mex", "To delete the .lst listing file", "To add a second Halt"], a: 1,
        why: "The simulator runs the .mex file. After each change you must assemble again and then load again.", not: ["The format changes how a value looks. It cannot bring back an old program.", "", "The listing is only for reading. The simulator does not run it.", "One Halt is enough, and it is not related to old results."] },
      { q: "Two data lines are <code>P, DEC 11</code> and <code>Q, HEX 11</code>. What is P + Q in decimal?", c: ["22", "34", "28", "17"], a: 2,
        why: "HEX 11 is 1 &times; 16 + 1 = 17. So 11 + 17 = 28.", not: ["This treats both numbers as decimal.", "This treats both numbers as hex: 17 + 17.", "", "This is Q alone."] },
      { q: "How does the CPU know that <code>LoadI 300</code> is indirect and <code>Load 300</code> is direct?", c: ["Bit 15 is an I flag", "The opcodes are different", "The word at 300 has a pointer mark", "The addresses are in different ranges"], a: 1,
        why: "Load is opcode 1 and LoadI is opcode D. The control unit needs nothing else.", not: ["MARIE has no I flag. Bit 15 is simply part of the 4-bit opcode.", "", "Memory words have no marks. The same word can be data, an address or an instruction.", "Both instructions use the same address 300."] },
      { q: "<code>JnS Sub</code> is at address 104, and the label Sub is at 200. What is true just after it executes?", c: ["M[200] = 104 and PC = 200", "M[200] = 104 and PC = 201", "M[104] = 200 and PC = 200", "M[200] = 105 and PC = 201"], a: 3,
        why: "PC was already 105 after the fetch. JnS saves 105 at 200, then continues at 200 + 1.", not: ["The saved address is the next instruction, and word 200 is not an instruction.", "If 104 were saved, the return would call the subroutine again forever.", "JnS writes at the subroutine label, not over itself.", ""] },
      { q: "Which lines skip the next instruction exactly when X &gt; Y?", c: ["Load X, Subt Y, Skipcond 800", "Load Y, Subt X, Skipcond 800", "Load X, Add Y, Skipcond 000", "Load X, Subt Y, Skipcond 000"], a: 0,
        why: "X - Y is above 0 exactly when X &gt; Y, and 800 tests for above 0.", not: ["", "This computes Y - X, so it skips when Y &gt; X.", "A sum does not compare two values.", "This skips when X - Y is negative, which means X &lt; Y."] },
      { q: "What happens if a program has no Halt after its last instruction and data words follow?", c: ["The assembler adds a Halt for you", "The CPU stops at the first DEC line", "The CPU runs the data as instructions", "PC goes back to address 000"], a: 2,
        why: "PC keeps increasing. MARIE cannot see a difference between data and code, so it decodes the data words.", not: ["The assembler translates what you wrote. It does not add lines.", "DEC is a directive for the assembler. At run time only a plain 16-bit word is there.", "", "PC simply goes to the next address."] },
      { q: "In one full run of <code>LoadI 150</code>, fetch included, how many times is memory read?", c: ["3", "2", "1", "4"], a: 0,
        why: "One read fetches the instruction, one reads the pointer, and one reads the data.", not: ["", "This counts the two operand reads but forgets the fetch.", "Even direct Load needs two reads: the fetch and the operand.", "Nothing else reads memory. Decoding uses IR only."] },
      { q: "What is AC after these lines?", code: "Load A\nSubt B\nSkipcond 000\nClear\nAdd A\nHalt\nA, DEC 5\nB, DEC 8", c: ["5", "0", "2", "-3"], a: 2,
        why: "5 - 8 = -3, which is below 0, so Clear is skipped. Then -3 + 5 = 2.", not: ["This is the result if Clear runs. It is skipped because AC is negative.", "This stops at Clear, but Clear never runs here.", "", "This forgets the Add A line."] },
      { q: "During execution of <code>Store 1F0</code>, which register sends the value to memory?", c: ["MBR", "MAR", "IR", "OutREG"], a: 0,
        why: "AC is copied to MBR, MAR gets the address, and then M[MAR] &larr; MBR.", not: ["", "MAR gives the address 1F0, not the value.", "IR holds the instruction 21F0 itself.", "OutREG sends values to the display, not to memory."] },
      { q: "You want an array walk to print 4 elements, but it prints the first element 4 times. Which line is most likely missing?", code: "Load Cur\nAdd One\n(?)\nLoadI Cur\nOutput", c: ["Clear", "Jump Cur", "Load One", "Store Cur"], a: 3,
        why: "The new address is only in AC. LoadI reads the pointer from memory, so the new value must be stored in Cur first.", not: ["Clear would throw away the new address.", "Jump Cur would run the pointer word as an instruction.", "This replaces the new address in AC with 1.", ""] }
    ],

    ps: [
      { n: "I-1", q: "Which full name matches the letters M-A-R-I-E?", c: ["Main Architecture Really Intended for Instructions and Execution", "Machine Architecture that is Really Intuitive and Educational", "Memory And Register Internal Engine", "Microcode Architecture for RISC Instruction Encoding"], a: 1,
        why: "MARIE was made for teaching, so the last two words are Intuitive and Educational.", not: ["The letters fit, but it is an invented name.", "", "Invented. MARIE is a whole computer, not only an engine for registers.", "MARIE is not a RISC encoding project."] },
      { n: "I-2", q: "Which MARIE register tells the CPU where the next instruction is?", c: ["Accumulator (AC)", "Program Counter (PC)", "Memory Buffer Register (MBR)", "Instruction Register (IR)"], a: 1,
        why: "PC holds the address of the next instruction. The fetch starts with MAR &larr; PC.", not: ["AC holds the working data value.", "", "MBR holds a word read from memory or going to it.", "IR holds the current instruction itself, not an address of the next one."], trap: "PC is where the next instruction is. IR is what the current instruction is." },
      { n: "I-3", q: "What does SKIPCOND do in a MARIE program?", c: ["Always jumps to another line", "Skips the next instruction when a test on AC is true", "Sets AC to zero", "Ends the program"], a: 1,
        why: "It tests AC against 0. If the test is true, PC gets one extra + 1, so one instruction is skipped.", not: ["That is Jump, which has no condition.", "", "That is Clear.", "That is Halt."] },
      { n: "I-4", q: "Which test on AC does SKIPCOND 400 make? (The problem set also writes it as 0100 in binary.)", c: ["AC &lt; 0", "AC = 0", "AC &gt; 0", "AC &ne; 0"], a: 1,
        why: "400 hex is 0100 0000 0000 in 12 bits. The CPU looks at bits 11 and 10, which are 01, and 01 means AC = 0.", not: ["That is condition 000 (bits 00).", "", "That is condition 800 (bits 10).", "The class handout has no such condition. To react to \"not zero\", use 400 and put a Jump after it."], trap: "0100 is only the first hex digit of 400 in binary. The two condition bits themselves are 01." },
      { n: "I-5", q: "Which instruction copies a word from memory into AC?", c: ["STORE", "LOAD", "INPUT", "GET"], a: 1,
        why: "Load X means AC &larr; M[X].", not: ["Store goes the other way: from AC to memory.", "", "Input also fills AC, but from the keyboard and not from memory.", "MARIE has no GET instruction."] },
      { n: "I-6", q: "What is HALT for?", c: ["It waits until someone presses a key", "It stops the program", "It erases all of memory", "It sets the Program Counter back to 000"], a: 1,
        why: "Halt ends execution. Registers and memory keep their last values, so you can read the results.", not: ["Halt does not wait and continue. The run is finished.", "", "Memory stays as it was.", "PC is not reset by Halt. Restart or Reset in the simulator does that."] },
      { n: "I-7", q: "What is the size of one word, and of one instruction, in basic MARIE?", c: ["8 bits", "16 bits", "32 bits", "64 bits"], a: 1,
        why: "4 opcode bits + 12 address bits = 16 bits, the same size as a data word.", not: ["8 bits is a byte. In the handout only InREG and OutREG are 8 bits.", "", "32 bits is common in other computers, not in MARIE.", "64 bits is typical for modern PCs."] },
      { n: "I-8", q: "An instruction has 4 bits for the opcode and 12 bits for the address. How many different memory locations can it name directly?", c: ["4² = 16", "2¹² = 4,096", "2¹⁶ = 65,536", "12 × 4 = 48"], a: 1,
        why: "Each address bit doubles the number of locations, so 12 bits give 2<sup>12</sup> = 4,096.", not: ["16 is the number of possible opcodes (2<sup>4</sup>), not locations.", "", "This uses all 16 bits, but 4 of them are the opcode.", "Multiplying the field sizes has no meaning here."] },
      { n: "I-9", q: "Where is the instruction itself kept while the CPU decodes and executes it?", c: ["Memory Address Register (MAR)", "Memory Buffer Register (MBR)", "Instruction Register (IR)", "Accumulator (AC)"], a: 2,
        why: "The fetch ends with IR &larr; MBR. The control unit then decodes the opcode from IR.", not: ["MAR holds an address, not an instruction.", "The instruction passes through MBR, but it stays in IR while it is decoded.", "", "AC holds data for calculations."], trap: "MBR holds the instruction only for a moment during the fetch. The word \"decoded\" points to IR." },
      { n: "I-10", q: "Which extension does a MARIE source file usually have?", c: [".exe", ".asm or .mas", ".bin", ".mar"], a: 1,
        why: "The desktop simulator saves source code as .mas. The .asm extension is common for assembly source in general.", not: [".exe is a Windows program.", "", ".bin is raw binary data, not source text.", ".mar looks like MARIE, but the simulator does not use it."], trap: "Source is .mas. The assembled file that you load and run is .mex." },
      { n: "I-11", q: "After Line 1 (Load x), what are AC, x, y and z?", code: TRACE, c: ["AC=10; x=2; y=10; z=0", "AC=2; x=2; y=2; z=0", "AC=2; x=2; y=10; z=0", "AC=10; x=2; y=2; z=0"], a: 2,
        why: "Load x copies 2 from x into AC. The old 10 is replaced. Memory does not change, so y is still 10.", not: ["This is the state before the line runs.", "y changes only on line 2.", "", "This changes y and forgets AC."] },
      { n: "I-12", q: "After Line 2 (Store y), what are AC, x, y and z?", code: TRACE, c: ["AC=10; x=2; y=10; z=0", "AC=2; x=2; y=2; z=0", "AC=2; x=2; y=10; z=0", "AC=10; x=2; y=2; z=0"], a: 1,
        why: "Store y copies AC (2) into y. The old 10 in y is lost, and AC stays 2.", not: ["This is the starting state.", "", "This is the state after line 1. Store has not happened yet.", "AC has been 2 since line 1."] },
      { n: "I-13", q: "After Line 3 (Add x), what are AC, x, y and z?", code: TRACE, c: ["AC=4; x=2; y=10; z=0", "AC=2; x=2; y=2; z=0", "AC=4; x=2; y=2; z=0", "AC=2; x=4; y=2; z=0"], a: 2,
        why: "AC = 2 + 2 = 4. The result goes to AC, and x keeps 2.", not: ["AC is right, but y became 2 on line 2.", "This is the state before the addition.", "", "The sum goes to AC, not to x."], trap: "Add x never changes x." },
      { n: "I-14", q: "After Line 4 (Subt y), what are AC, x, y and z?", code: TRACE, c: ["AC=4; x=2; y=4; z=0", "AC=2; x=2; y=2; z=0", "AC=4; x=2; y=2; z=0", "AC=2; x=4; y=2; z=0"], a: 1,
        why: "AC = 4 - 2 = 2. The value of y is 2, because line 2 changed it.", not: ["Subt does not store anything in y.", "", "This is the state after line 3.", "x is never changed in this program."], trap: "Use the new y (2), not the starting y (10)." },
      { n: "I-15", q: "The user types -2. After Line 5 (Input), what are AC, x, y and z?", code: TRACE, c: ["AC=-2; x=2; y=2; z=0", "AC=2; x=2; y=2; z=0", "AC=-2; x=4; y=2; z=0", "AC=2; x=4; y=2; z=0"], a: 0,
        why: "Input puts the typed value in AC. Memory does not change.", not: ["", "This is the state before the input arrives.", "AC is right, but x never became 4.", "AC is old, and x never became 4."] },
      { n: "I-16", q: "After Line 6 (Store z), what are AC, x, y and z?", code: TRACE, c: ["AC=-2; x=2; y=2; z=-2", "AC=-2; x=2; y=2; z=0", "AC=4; x=2; y=2; z=0", "AC=2; x=2; y=2; z=-2"], a: 0,
        why: "Store z copies -2 from AC into z. AC keeps -2.", not: ["", "This is the state before the store.", "AC was 4 only on line 3.", "z is right, but AC does not change back to 2."] },
      { n: "I-17", q: "After Line 7 (Output), what are AC, x, y and z?", code: TRACE, c: ["AC=-2; x=2; y=2; z=-2", "AC=2; x=2; y=2; z=-2", "AC=4; x=2; y=2; z=-2", "AC=-2; x=2; y=2; z=2"], a: 0,
        why: "Output shows AC on the display. It changes neither AC nor memory.", not: ["", "AC has been -2 since line 5.", "AC was 4 only on line 3.", "z received -2, with its sign, on line 6."] },
      { n: "I-18", q: "After Line 8 (Skipcond 000), what are AC, x, y and z?", code: TRACE, c: ["AC=-2; x=2; y=2; z=-2", "AC=2; x=2; y=2; z=-2", "AC=4; x=2; y=2; z=-2", "AC=-2; x=2; y=2; z=2"], a: 0,
        why: "Skipcond only tests AC. AC = -2 is below 0, so the test is true and PC moves one extra word. AC and memory stay the same.", not: ["", "Skipcond does not change the sign of AC.", "Skipcond does not load an old value.", "Skipcond does not write to memory."], trap: "The test is true, so the Halt on line 9 is skipped. The question asks for values only, and they do not change." },
      { n: "I-19", q: "What are AC, x, y and z at Line 9 (Halt)?", code: TRACE, c: ["AC=-2; x=2; y=2; z=-2", "AC=2; x=2; y=2; z=-2", "AC=4; x=2; y=2; z=-2", "AC=-2; x=2; y=2; z=2"], a: 0,
        why: "Halt changes no values, so they are the same as after line 8.", not: ["", "AC has been -2 since the Input line.", "AC was 4 only on line 3.", "z holds -2, not 2."], trap: "The question assumes Halt runs. On a real MARIE, line 8 skips it and the CPU continues into the words after line 9. The four values at this point are the same in both cases, so a is the answer." },
      { n: "I-20", q: "What does the program show as output?", code: TRACE, c: ["2", "-2", "4", "-4"], a: 1,
        why: "Output runs on line 7, when AC holds the input value -2.", not: ["2 was in AC on line 4, before Input replaced it.", "", "4 was in AC on line 3 only.", "Nothing in the program calculates -4."] },
      { n: "I-21", q: "With direct addressing in MARIE, what is in the address field of the instruction?", c: ["The data value (operand) itself", "The memory address where the operand is", "The address of a cell that holds the operand's address", "An offset to add to the Program Counter"], a: 1,
        why: "In Load X, X is the address of the data. One read, M[X], gets the operand.", not: ["That is immediate addressing.", "", "That is indirect addressing, as in LoadI.", "That is PC-relative addressing, which MARIE does not have."] },
      { n: "I-22", q: "Which instruction uses indirect addressing?", c: ["Load 100", "LoadI 100", "Add 200", "Store 300"], a: 1,
        why: "The letter I at the end means indirect. LoadI reads a pointer at 100, then reads the data at that address.", not: ["Load is direct: it takes the word in 100 itself.", "", "Add is direct. The indirect form is AddI.", "Store is direct. It writes AC straight to 300."] },
      { n: "I-23", q: "Address 100 holds 250, and address 250 holds 42. What does LoadI 100 put in AC?", c: ["100", "250", "42", "0"], a: 2,
        why: "First read: M[100] = 250, used as an address. Second read: M[250] = 42, which goes to AC.", not: ["100 is the address in the instruction, not data.", "250 is what direct Load 100 would give. It is only the pointer.", "", "Nothing sets AC to 0. Both cells have values."], trap: "Treat 250 as an address in the same base as 100. In the simulator addresses are hex, so you must write the pointer as HEX 250, not DEC 250." },
      { n: "I-26", q: "What are AC and D when this program stops?", code: "Load A\nAdd B\nSubt C\nStore D\nHalt\nA, DEC 10\nB, DEC 5\nC, DEC 3\nD, DEC 0", c: ["AC = 12, D = 12", "AC = 10, D = 10", "AC = 15, D = 0", "AC = 8, D = 8"], a: 0,
        why: "10 + 5 = 15, then 15 - 3 = 12. Store D copies 12 into D, and AC keeps 12.", not: ["", "This stops after Load A.", "This stops after Add B, before Subt and Store.", "8 is 10 - 5 + 3, which mixes up Add and Subt."] },
      { n: "I-27", q: "How many times does the instruction at LOOP run before the program reaches a Halt or branches away?", code: "      Load N\n      Store X\nLOOP, Load X\n      Subt ONE\n      Skipcond 400\n      Jump DONE\n      Halt\nDONE, Load X\n      Store N\n      Halt\nN,    DEC 3\nX,    DEC 0\nONE,  DEC 1", c: ["1 time", "3 times", "4 times", "Infinite loop"], a: 0,
        why: "X = 3, so AC = 3 - 1 = 2. Skipcond 400 is false because AC is not 0. Jump DONE runs and leaves. Nothing jumps back to LOOP.", not: ["", "N = 3 looks like a counter, but no line jumps back and X is never reduced in memory.", "This counts an extra final test, as in a real loop. This program has no real loop.", "An infinite loop needs a jump back. The only jump goes forward to DONE."], trap: "The label is called LOOP, but the only jump goes forward. The first Halt is never reached: the program ends at the second one, with AC = 3." }
    ],

    refs: [
      ["The Essentials of Computer Organization and Architecture, chapter 4 sample. L. Null and J. Lobur, Jones and Bartlett", "https://samples.jbpub.com/9781449600068/00068_CH04_Null3e.pdf"],
      ["A Guide to the MARIE Machine Simulator Environment. Null and Lobur, copy hosted by York University", "https://www.eecs.yorku.ca/~jeff/courses/fun/compiler/Marie/DocumentationFromWeb/MarieGuide.pdf"],
      ["MARIE Instruction Set (with Opcodes). MARIE.js project wiki", "https://github.com/MARIE-js/MARIE.js/wiki/MARIE-Instruction-Set-(with-Opcodes)"]
    ]
  });
})();

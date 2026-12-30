CSC.topic({
  id: "asm", n: 1, title: "Assembly language fundamentals", short: "Assembly",
  source: "Chapter 6 handout and video",
  intro: "Assembly is the readable form of the instructions a CPU runs. The exam asks why it exists, which tool does what, and what a register holds after a few lines of code.",
  sections: [
    { id: "levels", title: "Where assembly sits", html: `
<p>A computer can be described in levels. Each level hides the details of the one below it.</p>
<div class="scroll"><table>
<tr><th>Level</th><th>What it looks like</th></tr>
<tr><td>Application</td><td>A payroll app or a browser. Users never see code.</td></tr>
<tr><td>High-level language</td><td>C, Java, Python. One line can state a whole calculation.</td></tr>
<tr><td>Assembly language</td><td>Short names for CPU steps, such as <code>MOV</code> and <code>ADD</code>.</td></tr>
<tr><td>Machine language</td><td>The same steps as binary numbers. This is what the CPU fetches.</td></tr>
<tr><td>Microprogram</td><td>Control steps inside some CPUs that carry out one machine instruction.</td></tr>
<tr><td>Hardware</td><td>Circuits: registers, ALU, buses.</td></tr>
</table></div>
<p>The key difference is how many machine instructions one line becomes.</p>
<ul>
<li><mark class="s" data-why="What this sentence is about. Compare it with the high-level statement below.">One assembly instruction</mark> usually becomes <mark class="p" data-why="What one assembly line turns into. The next bullet has the opposite count: many.">one</mark> machine instruction. The mapping is <mark class="u" data-why="Only assembly and machine code match this way. It is what separates assembly from a high-level language.">one-to-one</mark>.</li>
<li><mark class="s" data-why="The other side of the comparison.">One high-level statement</mark> can <mark class="p" data-why="What it does. Many is the word that separates it from assembly.">become many machine instructions</mark>. The mapping is <mark class="u" data-why="This is the mark of a high-level language: one line, many machine steps.">one-to-many</mark>.</li>
</ul>
<h3>Worked example: D = A * B + 10</h3>
<p>One line in C needs four steps in assembly:</p>
<pre>mov  eax, A      ; load A
imul eax, B      ; multiply by B
add  eax, 10     ; add 10
mov  D, eax      ; store the result</pre>
<p>If A = 6 and B = 7, EAX holds 6, then 42, then <mark class="n" data-why="The last value EAX holds before the store. Questions ask for the final value, not a middle one.">52</mark>. The last line copies 52 to D.</p>
<div class="note trap"><b>Trap.</b> One-to-one is the normal case, not a law. Some assemblers offer macros and pseudo-instructions that expand to several instructions, and directives such as <code>.data</code> produce no instruction. For the exam, answer <mark class="t" data-why="Choices use rare cases such as macros to pull you away. The normal case is the expected answer.">one-to-one for assembly</mark>.</div>` },

    { id: "why", title: "Why high level, and why assembly", html: `
<div class="scroll"><table>
<tr><th>Choose a high-level language for</th><th>Choose assembly for</th></tr>
<tr><td>Faster development</td><td>Direct control of registers, memory and ports</td></tr>
<tr><td>Easier maintenance</td><td>Small and fast code in a critical spot</td></tr>
<tr><td>Portable code: compile again for another CPU</td><td>Building compilers, boot code, drivers, and studying ISA design</td></tr>
</table></div>
<p><mark class="s" data-why="The topic of the whole chapter.">Assembly</mark> <mark class="p" data-why="What it does that Python or C cannot do.">names real CPU parts</mark>, so there is <mark class="u" data-why="No other programming language has this. It is why assembly can control registers and ports directly.">no abstraction layer</mark> between your line and the instruction the CPU runs. Python, for example, has no word for "register EBX". The cost is that assembly is <mark class="u" data-why="The price of direct control. If a choice says assembly runs on any CPU, it is wrong.">not portable</mark>. It belongs to one <b>instruction set architecture</b> (ISA), the list of instructions and registers that a CPU family understands. x86 code does not run on an ARM phone.</p>
<h3>Why compiler builders must know assembly</h3>
<p>A compiler first turns source code into an <b>intermediate representation</b> (IR), a form that is not tied to one CPU. Its last stages must <mark class="p" data-why="The compiler's last job, and the one that needs assembly knowledge.">lower the IR into machine code</mark>. That means three jobs:</p>
<ul>
<li>Choose which target instructions to use. This is <mark class="s" data-why="The name of the first of the three jobs. A question may describe it and ask for this term.">instruction selection</mark>.</li>
<li>Decide which values stay in registers.</li>
<li>Lay out the <b>stack frame</b>, the memory a function uses for its return address and local variables.</li>
</ul>
<p>You cannot do these jobs well without knowing the target's assembly. Knowing it does not remove the earlier stages (lexical analysis, parsing, semantic checks), and it does not guarantee a compiler without bugs.</p>
<div class="note trap"><b>Trap.</b> Hand-written assembly is not always faster. A modern compiler often does as well. Answers with <mark class="t" data-why="Absolute words are a warning sign. One exception is enough to make such a choice false.">always, never or guarantees</mark> are usually wrong.</div>` },

    { id: "parts", title: "The parts of one instruction", html: `
<pre>START:  MOV  AX, BX    ; copy BX into AX
label   mnemonic  operands    comment</pre>
<div class="scroll"><table>
<tr><th>Part</th><th>Job</th><th>Here</th></tr>
<tr><td><mark class="s" data-why="One of the four parts of an instruction.">Label</mark></td><td><mark class="p" data-why="The label's only job. It does no work when the program runs.">Names a position</mark> so that a jump can refer to it</td><td><code>START:</code></td></tr>
<tr><td>Mnemonic</td><td>The readable name of the operation</td><td><code>MOV</code></td></tr>
<tr><td>Operands</td><td>What the operation works on</td><td><code>AX, BX</code></td></tr>
<tr><td>Comment</td><td>For people. The assembler skips it</td><td><code>; copy BX...</code></td></tr>
</table></div>
<p>In Intel syntax the <mark class="u" data-why="Intel syntax puts the place that changes first. Read every x86 line this way.">destination</mark> comes first and the source comes second. So <code>mov ax, bx</code> changes <mark class="p" data-why="Only the destination changes. BX is the source, so it keeps its value.">AX</mark>, and BX keeps its value.</p>
<p>Two words are easy to mix up. The <mark class="s" data-why="Half of a pair the exam mixes up. This is the half that people read.">mnemonic</mark> is <mark class="p" data-why="What a mnemonic is. The clue word is person.">the text a person writes</mark>. The <mark class="s" data-why="The other half of the pair. This is the half that the CPU reads.">opcode</mark> is <mark class="p" data-why="What an opcode is. The clue word is bits.">the group of bits in the machine instruction</mark> that tells the CPU <mark class="u" data-why="The opcode answers what to do. The operands answer with what.">which operation to do</mark>. The assembler turns the first into the second.</p>
<div class="note trap"><b>Trap.</b> <code>sub eax, ebx</code> means <mark class="t" data-why="Reading left to right gives the wrong sign. The first operand is the one you subtract from.">EAX = EAX − EBX</mark>. Reading it left to right as "subtract EAX from EBX" gives the wrong sign. With EAX = 3 and EBX = 10 the answer is −7, not 7.</div>` },

    { id: "tools", title: "From source file to running program", html: `
<div class="scroll"><table>
<tr><th>Tool</th><th>Input</th><th>Output or effect</th></tr>
<tr><td>Compiler</td><td>High-level source</td><td>Assembly or machine code</td></tr>
<tr><td>Assembler</td><td>Assembly source</td><td>An object file (machine code with some addresses still open)</td></tr>
<tr><td>Linker</td><td>Object files and libraries</td><td>One executable file</td></tr>
<tr><td>Loader</td><td>The executable on disk</td><td>The program in main memory, ready to start</td></tr>
<tr><td>Debugger</td><td>A running program</td><td>Runs step by step and shows registers and memory</td></tr>
</table></div>
<p>Remember each tool by its one key verb:</p>
<ul>
<li>The <mark class="s" data-why="First tool in the chain after the compiler. Its key verb is encode.">assembler</mark> <mark class="p" data-why="The assembler's job: text in, machine code out.">encodes mnemonics</mark> and works out label addresses.</li>
<li>The <mark class="s" data-why="Second tool. Its key verb is join.">linker</mark> <mark class="p" data-why="The linker's job. It needs the finished object files.">joins object files</mark> and <mark class="u" data-why="Only the linker does this. Clue in a question: external references.">fills in names that live in another file</mark>.</li>
<li>The <mark class="s" data-why="Third tool. Its key verb is load into memory.">loader</mark> <mark class="u" data-why="The other three tools are separate programs. This one belongs to the OS.">is part of the operating system</mark>. It <mark class="p" data-why="The loader's job. Clue in a question: into main memory.">copies the program into memory and starts it</mark>.</li>
<li>The <mark class="s" data-why="The tool for finding mistakes. It does not build anything.">debugger</mark> <mark class="p" data-why="The debugger's job. It works on a program that is already running.">lets you stop, step and look</mark>.</li>
</ul>
<h3>Worked example</h3>
<p>Your file <code>main.asm</code> calls <code>print</code>, which is in <code>io.asm</code>. The assembler makes <code>main.obj</code> and <code>io.obj</code>. In <code>main.obj</code> the address of <code>print</code> is still unknown. The linker finds it in <code>io.obj</code> and writes one <code>.exe</code>. If <code>print</code> exists nowhere, the error comes from the linker, not the assembler.</p>
<p>Common x86 assemblers are <b>NASM</b>, <b>TASM</b>, <b>MASM</b> and the <b>GNU assembler</b> (as). In the MARIE lab the simulator has its own assembler: the source is <mark class="n" data-why="The file you type. S stands for source.">.mas</mark> and the assembled file you load is <mark class="n" data-why="The file the simulator runs. X stands for executable.">.mex</mark>.</p>
<div class="note trap"><b>Trap.</b> A question that says "combines object files" or "resolves external references" is about the <mark class="t" data-why="Both tools work on finished machine code, so they are easy to swap. Combining files is always the linker.">linker, not the loader</mark>.</div>` },

    { id: "mov", title: "Registers, data sizes and MOV", lab: "asm-trace", html: `
<p>A <mark class="s" data-why="The term being defined."><b>register</b></mark> is a <mark class="p" data-why="What it is.">small storage place</mark> <mark class="u" data-why="This is what separates a register from memory, and why it is so fast.">inside the CPU</mark>. In x86 one register has several names, one for each size.</p>
<div class="scroll"><table>
<tr><th>Size</th><th>Registers</th><th>Data type</th><th>Bytes</th></tr>
<tr><td>8 bits</td><td>AL, BL</td><td>BYTE</td><td>1</td></tr>
<tr><td>16 bits</td><td>AX, BX</td><td>WORD</td><td>2</td></tr>
<tr><td>32 bits</td><td>EAX, EBX, ESI</td><td>DWORD</td><td>4</td></tr>
</table></div>
<p>These are not separate boxes. <mark class="u" data-why="AL is not a separate register. It is part of AX, so changing one changes the other.">AL is the low 8 bits</mark> of AX, and <mark class="u" data-why="The same idea one size up: AX sits inside EAX.">AX is the low 16 bits</mark> of EAX. If you write AX, you also change AL.</p>
<h3>Worked example</h3>
<p>The memory holds <code>count BYTE 100</code>, <code>wVal WORD 2</code> and <code>dVal DWORD 5</code>.</p>
<pre>mov bl, count    ; BL = 100
mov ax, wVal     ; AX = 2, so AL = 2
mov count, al    ; count = 2
mov eax, dVal    ; EAX = 5</pre>
<p>At the end BL = 100, count = <mark class="n" data-why="The answer is 2, not 100, because the second line already changed AL.">2</mark> and EAX = 5. The third line copies AL, and AL is 2 because the second line changed AX.</p>
<h3>The MOV rules</h3>
<ul>
<li><mark class="s" data-why="The most used instruction, and the one most questions trace.">MOV</mark> <mark class="p" data-why="The name says move, but the action is copy."><b>copies</b></mark>. The source <mark class="u" data-why="After MOV, both places hold the same value.">does not become empty</mark>.</li>
<li>Both operands must have the <mark class="u" data-why="A rule that makes many choices invalid. Check the sizes before anything else.">same size</mark>. <code>mov eax, count</code> is wrong when count is a BYTE.</li>
<li>No <mark class="u" data-why="The rule asked most often: MOV can never have two memory operands.">memory-to-memory</mark> copy. Go through a register: <code>mov eax, var2</code>, then <code>mov var1, eax</code>.</li>
<li>The destination can be a register or memory. It can never be a constant.</li>
<li>Segment registers have extra limits. <mark class="u" data-why="CS is the exception among segment registers. A choice with CS first is invalid.">CS cannot be a destination</mark>. A segment register cannot receive a constant or another segment register directly. Use <code>mov ax, 1234h</code>, then <code>mov ds, ax</code>.</li>
</ul>
<div class="note trap"><b>Trap.</b> <code>mov al, 0FFh</code> does not clear the rest of EAX. If EAX was 12345678h, it becomes <mark class="t" data-why="Only the low 8 bits change. The other 24 bits stay, so EAX is not 000000FFh.">123456FFh</mark>.</div>` },

    { id: "arith", title: "ADD, SUB, INC, DEC, NEG", html: `
<div class="scroll"><table>
<tr><th>Instruction</th><th>Effect</th><th>EAX afterward</th></tr>
<tr><td><code>mov eax, 12</code></td><td>Copy 12</td><td>12</td></tr>
<tr><td><code>add eax, 5</code></td><td>12 + 5</td><td>17</td></tr>
<tr><td><code>sub eax, 3</code></td><td>17 − 3</td><td>14</td></tr>
<tr><td><code>inc eax</code></td><td>14 + 1</td><td>15</td></tr>
<tr><td><code>dec eax</code></td><td>15 − 1</td><td>14</td></tr>
<tr><td><code>neg eax</code></td><td>Change the sign</td><td><mark class="n" data-why="NEG flips the sign, so 14 becomes minus 14.">−14</mark></td></tr>
</table></div>
<p><mark class="s" data-why="The instruction being defined."><b>NEG</b></mark> <mark class="p" data-why="It changes its own operand, so there is no second operand.">replaces a value</mark> with its <mark class="u" data-why="The method behind NEG: flip every bit, then add 1.">two's complement</mark>. That is the usual binary way to store negative numbers: flip every bit, then add 1. As 32 bits, −14 is <code>FFFFFFF2h</code>. NEG does not mean "make it negative": if EAX holds −9, <code>neg eax</code> gives <mark class="n" data-why="Shows that NEG flips the sign. A negative number becomes positive.">9</mark>.</p>
<h3>Operand rules</h3>
<ul>
<li><mark class="s" data-why="The two-operand group.">ADD and SUB</mark> <mark class="p" data-why="Count the operands first. It rules out wrong choices quickly.">take two operands</mark>. <mark class="u" data-why="The limit for two-operand arithmetic. Two memory operands are not allowed.">At most one</mark> of them may be in memory.</li>
<li><mark class="s" data-why="The one-operand group.">INC, DEC and NEG</mark> <mark class="p" data-why="If you see two operands with one of these, the line is invalid.">take one operand</mark>. It must be a <mark class="u" data-why="The result must be stored somewhere, so a constant cannot be the operand.">register or memory</mark> location, because the result has to be written back. <code>inc 5</code> is invalid.</li>
</ul>
<h3>When a small register is full</h3>
<p>AL has 8 bits, so it holds 0 to 255. If AL = FFh and you run <code>add al, 1</code>, AL becomes <mark class="n" data-why="An 8-bit register goes back to 0 after 255. The extra 1 goes to the carry flag, not to AH.">0</mark>. The extra 1 goes to the carry flag. It does not move into the upper part of AX.</p>
<div class="note trap"><b>Trap.</b> DEC has two meanings in this course. In x86, <code>dec eax</code> subtracts 1. In MARIE, <code>Num1, DEC 7</code> <mark class="t" data-why="The same three letters do two jobs. In MARIE, DEC only stores a number.">stores the decimal number 7</mark> and is not an instruction.</div>` },

    { id: "modes", title: "Addressing modes", lab: "asm-modes", html: `
<p>An <mark class="s" data-why="The term being defined."><b>addressing mode</b></mark> is <mark class="p" data-why="What it is: a rule, not a place.">the rule that tells the CPU</mark> <mark class="u" data-why="The key words. A mode answers where the value is, not what to do with it.">where to find an operand</mark>. Judge each operand alone. Exam questions usually ask about the source.</p>
<div class="scroll"><table>
<tr><th>Mode</th><th>Example</th><th>Where the value is</th><th>Data memory reads</th></tr>
<tr><td>Register</td><td><code>mov eax, ebx</code></td><td>In EBX</td><td>0</td></tr>
<tr><td>Immediate</td><td><code>add eax, 5</code></td><td>Inside the instruction</td><td>0</td></tr>
<tr><td>Direct memory</td><td><code>mov eax, var1</code></td><td>In the cell named var1</td><td>1</td></tr>
<tr><td>Register indirect</td><td><code>mov eax, [ebx]</code></td><td>In the cell whose address is in EBX</td><td>1</td></tr>
</table></div>
<p>Four quick tests for the source operand:</p>
<ul>
<li>A <mark class="u" data-why="The clue that gives the mode away.">plain number</mark> is <mark class="s" data-why="The mode whose value sits inside the instruction.">immediate</mark>.</li>
<li>A register name with <mark class="u" data-why="No brackets means the value is in the register itself.">no brackets</mark> is <mark class="s" data-why="The mode whose value sits in a register. No memory is read.">register</mark>.</li>
<li>A <mark class="u" data-why="A name you made up stands for a memory cell.">variable name</mark> is <mark class="s" data-why="The mode that names a memory cell. One memory read.">direct memory</mark>.</li>
<li>A register <mark class="u" data-why="Brackets mean the register holds an address, not the value.">inside brackets</mark> is <mark class="s" data-why="The mode where the register holds an address. One memory read.">register indirect</mark>. The register works as a pointer.</li>
</ul>
<h3>Worked example</h3>
<p>EBX holds 1000h. The memory cell at 1000h holds 10000h.</p>
<ul>
<li><code>mov eax, ebx</code> gives EAX = <mark class="n" data-why="No brackets, so EAX gets the address itself.">1000h</mark>, the address itself.</li>
<li><code>mov eax, [ebx]</code> gives EAX = <mark class="n" data-why="Brackets mean go to that address, so EAX gets the value stored there.">10000h</mark>, the value stored there.</li>
</ul>
<div class="note trap"><b>Trap.</b> The class uses MASM style, where <code>mov eax, var1</code> <mark class="t" data-why="In MASM a plain variable name already reads memory. In NASM the same line gives the address.">reads the value</mark> of var1. In NASM you must write <code>[var1]</code> to read memory. In MASM, <code>OFFSET var1</code> gives the address.</div>` },

    { id: "array", title: "Walking through an array with ESI", html: `
<p><mark class="s" data-why="What the rule is about. MARIE memory counts in words instead.">x86 memory</mark> is <mark class="p" data-why="How x86 counts memory. This is why the next element is 4 away for a DWORD, not 1.">byte-addressed</mark>: <mark class="u" data-why="This is what byte-addressed means, in plain words.">every byte has its own address</mark>. An array is a row of equal elements, so the next element is one element size away, not 1 away.</p>
<div class="note calc"><b>Address of element k (counting from 1).</b> address = <mark class="n" data-why="The formula for any element. The k − 1 is there because the first element is 0 steps away.">base + (k − 1) × size</mark>. The size is 1 for BYTE, 2 for WORD, 4 for DWORD.</div>
<h3>Worked example: add three DWORDs</h3>
<pre>.data
array DWORD 10000h, 20000h, 30000h
.code
mov esi, OFFSET array   ; ESI = address of the first element
mov eax, [esi]          ; EAX = 10000h
add esi, 4              ; move to the next DWORD
add eax, [esi]          ; EAX = 30000h
add esi, 4
add eax, [esi]          ; EAX = 60000h</pre>
<p>If the array starts at 1000h, ESI holds 1000h, then 1004h, then <mark class="n" data-why="Two steps of 4 from 1000h. The third element is always two sizes from the base.">1008h</mark>. The sum is 60000h, which is 393,216 in decimal.</p>
<p>There are two kinds of ADD here. <code>add esi, 4</code> moves the <mark class="p" data-why="Adding to ESI changes where you look, not the sum.">pointer</mark>. <code>add eax, [esi]</code> adds the <mark class="p" data-why="Adding [esi] to EAX changes the sum, not where you look.">data</mark>. Follow them in two separate columns when you trace.</p>
<h3>Hexadecimal reminder</h3>
<p>Element 5 of a DWORD array at 2000h is 16 bytes after the base. 16 is 10h, so the address is <mark class="n" data-why="16 in decimal is 10h. Adding 16 to a hex address as if it were hex gives the wrong 2016h.">2010h</mark>, not 2016h.</p>
<div class="note trap"><b>Trap.</b> The third element is <mark class="t" data-why="People multiply by 3 for the third element. The first element is at distance 0, so use 2.">two sizes</mark> from the base, not three. A DWORD array at 2000h has its third element at 2008h.</div>` }
  ],
  cheat: [
    `Assembly to machine code: <mark class="u" data-why="Only assembly matches machine code line for line.">one-to-one</mark>. High-level to machine code: <mark class="u" data-why="One line in C or Python becomes many machine steps.">one-to-many</mark>. D = A*B + 10 takes <mark class="n" data-why="Load, multiply, add, store.">4 steps</mark>.`,
    `<mark class="s" data-why="The topic. Learn the order as one list.">Levels</mark>, top to bottom: application, high-level, assembly, machine, microprogram, hardware.`,
    `<mark class="s" data-why="The topic of this line.">Assembly</mark> <mark class="p" data-why="What it can do that high-level languages cannot.">controls registers, memory and ports</mark> with <mark class="u" data-why="Its special strength.">no abstraction layer</mark>, but it is <mark class="u" data-why="Its price: the code is not portable.">tied to one ISA</mark>.`,
    `<mark class="s" data-why="Who needs assembly knowledge.">Compiler builders</mark> use assembly knowledge to <mark class="p" data-why="The compiler's last stage.">lower IR to machine code</mark>: instruction selection, registers, stack frames.`,
    `<mark class="s" data-why="Tool 1.">Assembler</mark> <mark class="p" data-why="Text becomes machine code.">encodes</mark>. <mark class="s" data-why="Tool 2.">Linker</mark> <mark class="p" data-why="Clue: external references.">joins object files</mark>. <mark class="s" data-why="Tool 3, part of the OS.">Loader</mark> <mark class="p" data-why="Clue: main memory.">puts the program in memory</mark>. <mark class="s" data-why="The tool for finding mistakes.">Debugger</mark> <mark class="p" data-why="It works on a running program.">steps through it</mark>.`,
    `<mark class="s" data-why="The rule for reading every x86 line.">Intel order</mark> is <mark class="u" data-why="The first operand is the one that changes.">destination, source</mark>. <code>sub eax, ebx</code> is <mark class="t" data-why="Reading left to right gives the wrong sign.">EAX = EAX − EBX</mark>.`,
    `<mark class="s" data-why="The smallest type.">BYTE</mark> <mark class="n" data-why="1 byte.">8 bits</mark> (AL), <mark class="s" data-why="The middle type.">WORD</mark> <mark class="n" data-why="2 bytes.">16 bits</mark> (AX), <mark class="s" data-why="Double word.">DWORD</mark> <mark class="n" data-why="4 bytes.">32 bits</mark> (EAX). <mark class="u" data-why="Changing the small one changes the big one.">AL is inside AX, and AX is inside EAX</mark>.`,
    `<mark class="s" data-why="It copies. The source keeps its value.">MOV</mark>: <mark class="u" data-why="The two rules that make most wrong choices invalid.">same size, no memory to memory</mark>, no constant as destination, <mark class="t" data-why="The one segment register you cannot load with MOV.">CS is never a destination</mark>.`,
    `<mark class="s" data-why="One operand.">INC</mark> <mark class="p" data-why="What it does.">adds 1</mark>, <mark class="s" data-why="One operand.">DEC</mark> <mark class="p" data-why="In MARIE, DEC only stores a decimal number.">subtracts 1</mark>, <mark class="s" data-why="One operand.">NEG</mark> <mark class="p" data-why="A negative value becomes positive.">flips the sign</mark>. All three need <mark class="u" data-why="A constant has no place to store the result.">a register or memory operand</mark>.`,
    `Modes: <code>ebx</code> <mark class="s" data-why="No brackets, no memory read.">register</mark>, <code>5</code> <mark class="s" data-why="The value is inside the instruction.">immediate</mark>, <code>var1</code> <mark class="s" data-why="A name stands for a memory cell.">direct memory</mark>, <code>[ebx]</code> <mark class="s" data-why="Brackets: the register holds an address.">register indirect</mark>.`,
    `<mark class="s" data-why="Counting from 1.">Element k</mark> is at <mark class="n" data-why="The first element is 0 steps away, so subtract 1.">base + (k − 1) × size</mark>. ESI moves by <mark class="n" data-why="A DWORD has 4 bytes, and x86 counts in bytes.">4</mark> for a DWORD.`,
    `<code>OFFSET array</code> gives <mark class="p" data-why="Where the array is.">the address</mark>. <code>[esi]</code> gives <mark class="p" data-why="What is stored there.">the value at the address</mark>.`
  ],
  cards: [
    ["How many machine instructions does one assembly instruction usually become?", "One. The mapping is one-to-one. A high-level statement is one-to-many."],
    ["Name the six language levels from top to bottom.", "Application, high-level language, assembly, machine language, microprogram, hardware."],
    ["Give three reasons to use a high-level language.", "Faster development, easier maintenance, and portability to other CPUs."],
    ["Give three reasons to use assembly.", "Direct hardware control, small and fast code, and the knowledge needed to build compilers and design an ISA."],
    ["Why can assembly control hardware directly?", "Its instructions name real registers, memory addresses and ports, with no software abstraction layer in between."],
    ["How does assembly knowledge help a compiler writer?", "It shows how to lower the intermediate representation into good machine code: which instructions to select, what goes in registers, and how to build stack frames."],
    ["Mnemonic or opcode: which one does the CPU see?", "The opcode, a group of bits. The mnemonic is the readable name that the assembler translates."],
    ["In <code>MOV AX, BX</code>, which operand changes?", "AX, the destination. BX is the source and keeps its value."],
    ["What does an assembler produce?", "An object file: machine code in which some outside addresses are still unresolved."],
    ["What does a linker do?", "It joins object files and libraries, resolves references between them, and writes one executable."],
    ["What does a loader do?", "It places the executable in main memory and starts it. It is part of the operating system."],
    ["Which tool shows EAX after every instruction?", "A debugger. It runs a program step by step and shows registers and memory."],
    ["Name three x86 assemblers.", "NASM, TASM and the GNU assembler (as). MASM is a fourth."],
    ["How many bytes are in BYTE, WORD and DWORD?", "1, 2 and 4 bytes."],
    ["How are AL, AX and EAX related?", "AL is the low 8 bits of AX. AX is the low 16 bits of EAX. Writing one changes the shared bits."],
    ["EAX = 12345678h. What is EAX after <code>mov al, 0FFh</code>?", "123456FFh. Only the low 8 bits change."],
    ["Why is <code>mov var1, var2</code> invalid?", "MOV cannot copy memory to memory. Copy var2 to a register first, then the register to var1."],
    ["Which segment register can never be a MOV destination?", "CS, the code segment register."],
    ["EAX = −9. What is EAX after <code>neg eax</code>?", "9. NEG changes the sign. It does not always give a negative number."],
    ["Why is <code>inc 5</code> invalid?", "INC must write its result back, and a constant has no place to write to. It needs a register or memory operand."],
    ["Name the source mode in <code>add eax, 5</code>.", "Immediate. The 5 is stored inside the instruction."],
    ["Name the source mode in <code>mov eax, [ebx]</code>.", "Register indirect. EBX holds the address of the value."],
    ["What is the difference between <code>mov esi, OFFSET array</code> and <code>mov eax, [esi]</code>?", "The first copies the address of the array. The second reads the value stored at that address."],
    ["Why do we write <code>add esi, 4</code> in a DWORD loop?", "Memory is byte-addressed and each DWORD takes 4 bytes, so the next element is 4 addresses away."],
    ["A WORD array starts at 3000h. Where is element 5?", "3008h. (5 − 1) × 2 = 8 bytes after the base."]
  ],
  quiz: [
    { q: "A compiler turns the single statement <code>D = A * B + 10</code> into four machine instructions. What does this show?",
      c: ["The mapping from high-level code is one-to-one", "The compiler added three instructions that are not needed", "The mapping from high-level code is one-to-many", "Every operator always needs exactly two instructions"], a: 2,
      why: "The CPU does one small step at a time: load A, multiply by B, add 10, store in D. One high-level line therefore becomes several machine instructions.",
      not: ["One-to-one describes assembly, where one line normally becomes one instruction.", "All four steps are needed: load, multiply, add and store.", "", "The statement has a multiply, an add and an assignment. Their steps do not follow a rule of two each."] },
    { q: "Which list goes from the most abstract level to the level closest to the circuits?",
      c: ["High-level, assembly, machine, microprogram", "Assembly, high-level, machine, microprogram", "High-level, machine, assembly, microprogram", "Microprogram, machine, assembly, high-level"], a: 0,
      why: "High-level code hides the most. Assembly names CPU steps, machine code is their binary form, and a microprogram controls the hardware that carries them out.",
      not: ["", "High-level languages are above assembly, not below it.", "Assembly is above machine code because it is the readable form of it.", "This is the right set in reverse order."] },
    { q: "<code>main.obj</code> calls a function that is defined in <code>math.obj</code>. Which tool connects the call to the function?",
      c: ["The compiler", "The loader", "The debugger", "The linker"], a: 3,
      why: "The linker joins object files and resolves references between them. The output is one executable.",
      not: ["The compiler has already finished when object files exist.", "The loader puts a finished executable into memory.", "The debugger only watches a program while it runs.", ""] },
    { q: "A student wants to stop before each instruction and see what EAX holds. Which tool is made for this?",
      c: ["Linker", "Debugger", "Assembler", "Loader"], a: 1,
      why: "A debugger runs a program one step at a time and shows registers and memory at every stop.",
      not: ["A linker joins object files before the program runs.", "", "An assembler only translates source code to machine code.", "A loader starts the program but does not show its state."] },
    { q: "What signed value is in EAX at the end?", code: "mov eax, 20\nsub eax, 6\nneg eax\ninc eax",
      c: ["15", "−15", "−13", "13"], a: 2,
      why: "20 − 6 = 14. NEG gives −14. INC adds 1, so −14 + 1 = −13.",
      not: ["This keeps 14 positive and adds 1, so NEG was skipped.", "This moves away from zero. Adding 1 to −14 moves toward zero.", "", "The size is right, but the minus sign from NEG is missing."] },
    { q: "EAX holds 11223344h. What does it hold after <code>mov al, 0AAh</code>?",
      c: ["112233AAh", "000000AAh", "1122AA44h", "AA223344h"], a: 0,
      why: "AL is the low 8 bits of EAX, which are the last two hex digits. Only 44 is replaced.",
      not: ["", "MOV to AL does not clear the other 24 bits.", "This changes AH, bits 8 to 15, not AL.", "This changes the highest byte. AL is the lowest one."] },
    { q: "<code>var1</code> and <code>var2</code> are DWORD variables. Which instruction does the assembler reject?",
      c: ["<code>mov eax, var1</code>", "<code>mov var1, eax</code>", "<code>mov var1, 100</code>", "<code>mov var1, var2</code>"], a: 3,
      why: "Both operands of the last one are in memory. MOV has no memory-to-memory form, so the value must pass through a register.",
      not: ["Memory to register is allowed.", "Register to memory is allowed.", "A constant may be copied to memory because the size of var1 is known.", ""] },
    { q: "A WORD array starts at 3000h. What is the address of its sixth element?",
      c: ["3006h", "300Ah", "300Ch", "3014h"], a: 1,
      why: "Five elements come before it. 5 × 2 bytes = 10 bytes, and 10 is Ah. 3000h + Ah = 300Ah.",
      not: ["This adds the element number and ignores the element size.", "", "This multiplies by 6. The sixth element has only five elements before it.", "This uses 4 bytes per element, the size of a DWORD."] },
    { q: "EBX holds 2000h. The DWORD at address 2000h is 75h. What does <code>mov eax, [ebx]</code> put in EAX?",
      c: ["2000h", "The address of EBX", "75h", "2075h"], a: 2,
      why: "The brackets make EBX a pointer. The CPU goes to address 2000h and reads the value there, 75h.",
      not: ["That is the result of <code>mov eax, ebx</code>, without brackets.", "A register has no memory address.", "", "The address and the value are not added."] },
    { q: "After <code>mov esi, OFFSET array</code>, what does ESI hold?",
      c: ["The address of the first element", "The value of the first element", "The number of elements in the array", "The size of one element in bytes"], a: 0,
      why: "OFFSET returns the address of a variable. Reading the element itself needs a second step, <code>[esi]</code>.",
      not: ["", "The value needs a memory read such as <code>mov eax, [esi]</code>.", "OFFSET knows nothing about the length of the array.", "The size comes from the type (BYTE, WORD, DWORD), not from OFFSET."] },
    { q: "In a loop over DWORDs, a student writes <code>inc esi</code> instead of <code>add esi, 4</code>. What does the next <code>[esi]</code> read?",
      c: ["The second element, because INC moves one element", "Nothing, because INC on ESI is invalid", "The first element again", "4 bytes that start inside the first element"], a: 3,
      why: "ESI moves by 1 byte, not by one DWORD. The read takes the last 3 bytes of element 1 and the first byte of element 2.",
      not: ["INC adds 1 to the address. It does not know the element size.", "INC works on any general register, and ESI is one.", "ESI did change, so the read does not start at the same byte.", ""] },
    { q: "Which code copies DWORD <code>var2</code> into DWORD <code>var1</code>?",
      c: ["<code>mov var1, var2</code>", "<code>mov eax, var2</code> then <code>mov var1, eax</code>", "<code>mov eax, var1</code> then <code>mov var2, eax</code>", "<code>mov var2, eax</code> then <code>mov eax, var1</code>"], a: 1,
      why: "The value must go from var2 to a register, then from the register to var1.",
      not: ["MOV cannot use two memory operands.", "", "This copies in the wrong direction, from var1 to var2.", "This destroys var2 with whatever was in EAX."] },
    { q: "<code>bVal</code> is a BYTE. Why is <code>mov eax, bVal</code> rejected?",
      c: ["EAX cannot receive data from memory", "bVal needs the OFFSET keyword", "The operand sizes are different", "MOV needs a constant as its source"], a: 2,
      why: "EAX is 32 bits and bVal is 8 bits. An ordinary MOV needs two operands of the same size, so <code>mov al, bVal</code> would work.",
      not: ["Memory to register is a normal MOV. The size is the problem.", "OFFSET would give an address, not fix the size of the value.", "", "The source can be a register, memory or a constant."] },
    { q: "Which segment register move is valid?",
      c: ["<code>mov ds, ax</code>", "<code>mov cs, ax</code>", "<code>mov ds, es</code>", "<code>mov ds, 1234h</code>"], a: 0,
      why: "A segment register other than CS can be loaded from a general 16-bit register such as AX.",
      not: ["", "CS can never be the destination of MOV.", "MOV cannot copy one segment register to another directly.", "A constant must go to a general register first."] },
    { q: "Why does x86 assembly source not assemble for an ARM phone?",
      c: ["ARM processors have no registers", "It must be linked before it is assembled", "ARM can run only high-level languages", "Mnemonics and registers belong to one ISA"], a: 3,
      why: "Assembly is a readable form of one instruction set. ARM has different instructions and different register names.",
      not: ["ARM has registers. They are just different ones.", "Linking comes after assembling.", "Every CPU runs machine code. High-level code must be translated first.", ""] },
    { q: "What is in EAX at the end?", code: "mov eax, 0\nmov al, 0FFh\nadd al, 1",
      c: ["100h", "0", "FFh", "1"], a: 1,
      why: "AL holds only 8 bits. FFh + 1 = 100h needs 9 bits, so AL wraps to 0. The extra bit goes to the carry flag, not to bit 8 of EAX.",
      not: ["This would be right for <code>add eax, 1</code>. Here only AL takes part.", "", "The ADD does change AL.", "The result wraps to 0, not to 1."] },
    { q: "The data is <code>count BYTE 9</code> and <code>wVal WORD 300</code>. What is <code>count</code> at the end?", code: "mov bl, count\nmov ax, wVal\nmov count, al",
      c: ["300", "9", "44", "1"], a: 2,
      why: "300 is 012Ch, so AX = 012Ch and AL = 2Ch, which is 44. The last line copies AL to count.",
      not: ["300 does not fit in one byte, whose largest value is 255.", "The third line replaces the old value of count.", "", "1 is AH, the upper byte of AX. The code copies AL."] },
    { q: "Where does the CPU find the source operand of <code>add eax, 4</code>?",
      c: ["Inside the instruction itself", "In the register EAX", "In memory at address 4", "In the first element of an array"], a: 0,
      why: "The constant 4 is encoded in the instruction. This is immediate mode, and it needs no data memory read.",
      not: ["", "EAX is the destination. It also supplies the other number, but 4 is not there.", "A plain number is a value, not an address, in this syntax.", "No array or pointer appears in this instruction."] },
    { q: "A team builds a payroll system that must run on two CPU families for ten years. Which reason best supports a high-level language?",
      c: ["It gives exact control of CPU ports", "It always produces the smallest code", "It lets the program run without translation", "It is easier to maintain and to move"], a: 3,
      why: "The team needs maintenance over years and portability across CPUs. These are the main strengths of high-level languages.",
      not: ["Direct port control is a strength of assembly.", "Hand-written assembly can be smaller, and nothing guarantees the smallest code.", "High-level code must be compiled or interpreted before the CPU can act on it.", ""] },
    { q: "In the machine code of <code>MOV AX, BX</code>, what are the bits that say \"do a move\" called?",
      c: ["The label", "The opcode", "The mnemonic", "The operand"], a: 1,
      why: "The opcode is the encoded operation field. MOV, the word, is the mnemonic.",
      not: ["A label names a position in the source code.", "", "The mnemonic is the text form. It does not exist in the machine code.", "The operands are AX and BX, the things being moved."] },
    { q: "The data is <code>array DWORD 5, 8, 20</code>. What signed value is in EAX at the end?", code: "mov esi, OFFSET array\nmov eax, [esi]\nadd esi, 8\nsub eax, [esi]",
      c: ["−3", "15", "−15", "−8"], a: 2,
      why: "EAX gets 5. ESI then moves 8 bytes, which is two DWORDs, so it points to 20. 5 − 20 = −15.",
      not: ["This subtracts 8, the second element. That element is only 4 bytes away.", "This subtracts in the wrong direction. SUB is destination minus source.", "", "This subtracts the 8 from 0. It uses the wrong element and forgets the 5."] },
    { q: "Which action is the job of the loader?",
      c: ["Placing the executable in memory to start it", "Turning mnemonics into opcodes", "Joining object files and libraries", "Checking the grammar of source code"], a: 0,
      why: "The loader is the operating system part that copies a finished program from disk to main memory and starts it.",
      not: ["", "That is the assembler.", "That is the linker.", "That is an early stage of the compiler."] },
    { q: "In MASM style, what is the source mode of <code>mov eax, var1</code>, and how many data memory reads does it need?",
      c: ["Immediate, 0 reads", "Register, 0 reads", "Register indirect, 1 read", "Direct memory, 1 read"], a: 3,
      why: "The label var1 stands for a fixed address in the instruction. The CPU reads that cell once.",
      not: ["var1 is a variable name, not a constant value.", "The source is not a register.", "Register indirect needs a register in brackets, such as <code>[ebx]</code>.", ""] },
    { q: "EAX holds −9. What does it hold after <code>neg eax</code> and then <code>dec eax</code>?",
      c: ["−10", "8", "10", "−8"], a: 1,
      why: "NEG turns −9 into 9. DEC subtracts 1, so the result is 8.",
      not: ["This skips NEG and only subtracts 1.", "", "This adds 1 after NEG. DEC subtracts.", "This changes the sign of the final result."] }
  ],
  ps: [
    { n: "I-24", q: "Why can assembly language control hardware parts directly in a way that high-level languages normally cannot?",
      c: ["It becomes bytecode that a managed virtual machine runs.", "It works on named CPU registers, memory addresses and hardware ports, with no software abstraction layer between.", "It does garbage collection for device drivers by itself.", "Its English-like syntax is translated line by line by the OS kernel while it runs."], a: 1,
      why: "Each assembly instruction stands for a machine instruction of that CPU. It can name a register, an address or a port, so the programmer decides exactly what the hardware does.",
      not: ["Bytecode on a virtual machine describes Java. It adds a layer instead of removing one.", "", "Assembly has no garbage collector. The programmer manages memory.", "An assembler translates the code before it runs. The kernel does not read it line by line."],
      trap: "\"No abstraction layer\" is about the language. Under an operating system, a user program still cannot touch ports or privileged registers freely, because the CPU's protection stops it." },
    { n: "I-25", q: "How does learning assembly directly help people who build or maintain compilers for high-level languages?",
      c: ["It makes lexical analysis, syntax trees and semantic checks unnecessary.", "It guarantees a compiler that never has a logic bug or a bad optimization.", "It forces all compilers to target JVM bytecode only.", "It shows how the intermediate representation (IR) is lowered into efficient machine code, stack frames and the right instructions for the target."], a: 3,
      why: "The back end of a compiler produces assembly or machine code. Its writers must know which instructions the target has, how registers are used and how a stack frame is laid out.",
      not: ["The front end still needs all three to understand the source code.", "Knowledge helps to find bugs, but it cannot guarantee that there are none.", "Compilers target many ISAs. JVM bytecode is only one possible target.", ""],
      trap: "Three choices use absolute words: unnecessary, guarantees, only. The correct one just describes the back end of a compiler." }
  ],
  refs: [
    ["Guide to x86 assembly, University of Virginia CS216", "https://www.cs.virginia.edu/~evans/cs216/guides/x86.html"],
    ["MOV instruction reference (from the Intel manual), F. Cloutier", "https://www.felixcloutier.com/x86/mov"],
    ["The NASM language, chapter 3 of the NASM manual", "https://www.nasm.us/xdoc/2.16.03/html/nasmdoc3.html"],
    ["OFFSET operator, Microsoft MASM reference", "https://learn.microsoft.com/en-us/cpp/assembler/masm/operator-offset?view=msvc-170"],
    ["Assembly language, Wikipedia", "https://en.wikipedia.org/wiki/Assembly_language"],
    ["Loader (computing), Wikipedia", "https://en.wikipedia.org/wiki/Loader_(computing)"],
    ["Instruction selection, Wikipedia", "https://en.wikipedia.org/wiki/Instruction_selection"]
  ]
});

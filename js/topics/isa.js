CSC.topic({
  id: "isa", n: 3, title: "Instruction set architecture", short: "ISA",
  source: "Chapter 8 handout",
  intro: "An ISA is the agreement between programs and the processor. The exam asks what belongs to it, how an instruction is built and run, where different machines keep their operands, and how CISC, RISC and EPIC divide the work.",
  sections: [
    {
      id: "contract", title: "The ISA is a contract",
      html: `
<p>Software is a list of instructions. Hardware is a set of circuits. They meet at one agreed point, the <mark class="s" data-why="The term this whole topic defines.">instruction set architecture (ISA)</mark>. Its role is to be <mark class="p" data-why="The definition to choose in a question. Interface is the key word.">the interface between hardware and software</mark>.</p>
<p>Think of a contract with two sides. The program promises to use only the instructions, registers and formats that the ISA defines. The processor promises to give the documented result for each one.</p>
<h3>ISA versus implementation</h3>
<p><mark class="s" data-why="One half of the comparison.">The ISA</mark> says <mark class="p" data-why="The ISA answers what. If a choice talks about how the circuits work, it is not the ISA.">what</mark> each instruction does. The implementation, also called the <mark class="s" data-why="The opposite of the ISA. Two chips can have one ISA and different versions of this.">microarchitecture</mark>, decides <mark class="p" data-why="The key word is how. The ISA only says what.">how the circuits do it</mark>.</p>
<p>Example: <code>ADD R1, R2, R3</code> with R2 = 4 and R3 = 9. The ISA promises R1 = 13. Chip X may need 1 clock cycle and chip Y may need 3. Both keep the contract, so the same program runs on both. Only the speed changes.</p>
<div class="note must"><b>One question to sort any item.</b> Can a correct program see it or name it? Then it belongs to the ISA. Does it change only speed, power or cost? Then it belongs to the implementation.</div>
<div class="scroll"><table>
<thead><tr><th scope="col">Part of the ISA</th><th scope="col">Not part of the ISA</th></tr></thead>
<tbody>
<tr><td>The instruction set: operations and their formats</td><td>Pipeline depth</td></tr>
<tr><td>Data types and sizes</td><td>Cache size and number of cache levels</td></tr>
<tr><td>Registers that a program can name</td><td>Clock frequency</td></tr>
<tr><td>Addressing modes: the ways to find an operand</td><td>Number of adders inside the chip</td></tr>
<tr><td>Control flow: branches, jumps, conditions</td><td><mark class="t" data-why="It is a real computer part, so it looks right. But it is a device outside the processor.">Disk storage</mark>, screens, fans, networks</td></tr>
</tbody></table></div>
<p>The left column is also the designer's checklist. Each line is a decision that must be made before anyone can write a program for the machine.</p>
<div class="note trap"><b>Trap.</b> A question may list real computer parts and ask which is not in the ISA. A disk is a real part, but it is a device outside the processor. An ISA can offer instructions that talk to devices. It does not contain the devices.</div>`
    },
    {
      id: "instruction", title: "Opcode, operand and mnemonic",
      html: `
<p>Memory stores an instruction as bits. This is machine code. Assembly language writes the same instruction with short names that people can read.</p>
<ul>
<li><mark class="s" data-why="Part 1 of an instruction. Say it with its job: operation.">Opcode</mark>: the <mark class="p" data-why="What an opcode is made of.">bits</mark> that say <mark class="u" data-why="The opcode answers what to do.">which operation to perform</mark>.</li>
<li><mark class="s" data-why="Part 2 of an instruction. Say it with its job: what the operation works on.">Operand</mark>: <mark class="p" data-why="What an operand can be.">the data, register or address</mark> that <mark class="u" data-why="The operand answers with what.">the operation uses</mark>.</li>
<li><mark class="s" data-why="The human version of the opcode.">Mnemonic</mark>: the <mark class="u" data-why="This word separates it from the opcode, which is bits.">readable</mark> <mark class="p" data-why="What a mnemonic is.">short name for an opcode</mark>, such as ADD, SUB or LOAD.</li>
</ul>
<h3>Split a real word</h3>
<p>A MARIE instruction has 16 bits: a <mark class="n" data-why="4 bits is one hex digit, so the first digit is the opcode.">4</mark>-bit opcode, then a <mark class="n" data-why="12 bits is three hex digits, so the last three are the address.">12</mark>-bit address. In hexadecimal one digit is 4 bits, so the first digit is the opcode and the other three are the address.</p>
<div class="scroll"><table>
<thead><tr><th scope="col">Word (hex)</th><th scope="col">Opcode</th><th scope="col">Address field</th><th scope="col">Mnemonic form</th></tr></thead>
<tbody>
<tr><td><code>1123</code></td><td><code>1</code> = 0001</td><td><code>123</code></td><td>Load 123: copy the word at 123 into AC</td></tr>
<tr><td><code>3123</code></td><td><code>3</code> = 0011</td><td><code>123</code></td><td>Add 123: add the word at 123 to AC</td></tr>
<tr><td><code>7000</code></td><td><code>7</code> = 0111</td><td>not used</td><td>Halt: no operand is written</td></tr>
</tbody></table></div>
<div class="note calc"><b>Field sizes.</b> A field of n bits has 2<sup>n</sup> patterns. Four opcode bits allow 2<sup>4</sup> = <mark class="n" data-why="2 to the power 4. The number of opcode bits limits the number of operations.">16</mark> operations. Twelve address bits reach 2<sup>12</sup> = 4,096 words. More bits for one field leave fewer bits for the others.</div>
<p>An <mark class="s" data-why="One of a pair."><strong>explicit</strong> operand</mark> is <mark class="p" data-why="You can see it in the line.">written in the instruction</mark>. An <mark class="s" data-why="The other one of the pair."><strong>implicit</strong> operand</mark> is <mark class="p" data-why="You cannot see it in the line.">not written</mark>, because <mark class="u" data-why="The reason it can be left out. In MARIE it is always AC.">the ISA already says where it is</mark>. In <code>Add 123</code>, the address is explicit and AC is implicit.</p>
<div class="note trap"><b>Trap.</b> Do not mix the pairs. The machine reads the <mark class="t" data-why="The machine never sees the word ADD. It reads bits.">opcode</mark>. The programmer types the mnemonic. The instruction register is a place in the CPU that holds the whole instruction. It is not a field of the instruction.</div>
<p>The same mnemonic can have a different encoding on another ISA. Always use the format of the machine in the question.</p>`
    },
    {
      id: "cycle", title: "The instruction cycle", lab: "isa-cycle",
      html: `
<p><mark class="s" data-why="Who does the work.">The processor</mark> <mark class="p" data-why="This loop is the instruction cycle.">repeats one loop for every instruction</mark>. The short form is <mark class="p" data-why="The three stages every version of the cycle has. Learn them in order.">fetch, decode, execute</mark>, and many books add a last step, <mark class="u" data-why="The step that some books add and others leave out. Read which list the question uses.">store (write back)</mark>. Your handout uses six stages. It is the same loop with more detail.</p>
<div class="scroll"><table>
<thead><tr><th scope="col">Short form</th><th scope="col">Handout stage</th><th scope="col">Add X, with AC = 7 and M[X] = 5</th></tr></thead>
<tbody>
<tr><td>Fetch</td><td>1. Fetch instruction</td><td>PC gives the address. The word <code>3123</code> arrives in IR.</td></tr>
<tr><td>Decode</td><td>2. Decode</td><td>The control unit reads opcode 3 (Add) and address 123 hex.</td></tr>
<tr><td>Execute</td><td>3. Fetch operand</td><td>The CPU reads 5 from address 123 hex.</td></tr>
<tr><td>Execute</td><td>4. Execute</td><td>The ALU works out 7 + 5 = 12.</td></tr>
<tr><td>Store</td><td>5. Save result</td><td>12 is written to <mark class="t" data-why="Add leaves its result in AC. Writing to memory needs a separate Store.">AC</mark>, not to memory.</td></tr>
<tr><td>Back to fetch</td><td>6. Select next instruction</td><td>The next address in order, unless a jump or a taken branch changes it.</td></tr>
</tbody></table></div>
<div class="note must"><b>Learn it with the reasons.</b> You cannot decode a word you have not fetched. You cannot fetch the operand before decoding tells you its address. You cannot add before you have the operand. You cannot save before you have a result.</div>
<h3>Two registers to follow</h3>
<p>The <mark class="s" data-why="The register about the next instruction.">program counter (PC)</mark> holds <mark class="p" data-why="PC holds a place, and the clue word is next.">the address of the next instruction</mark>. The <mark class="s" data-why="The register about the current instruction.">instruction register (IR)</mark> holds <mark class="p" data-why="IR holds the instruction itself, and the clue word is now.">the instruction being worked on now</mark>.</p>
<p>When code runs in order, PC grows by the length of one instruction. A MARIE instruction is one word and MARIE counts in words, so PC grows by <mark class="n" data-why="One instruction is one word in MARIE, and MARIE counts in words.">1</mark>. A machine with 4-byte instructions that counts in bytes adds 4.</p>
<div class="note trap"><b>When does PC change?</b> The handout lists "select next instruction" last. In MARIE the +1 already happens during fetch, and a jump replaces the value later. Both descriptions give the same next instruction. If a question asks for the order of stages, follow the handout.</div>
<p>An indirect instruction such as AddI X needs one more memory read in stage 3. The first read gets a pointer and the second gets the operand.</p>`
    },
    {
      id: "machines", title: "Four places to keep operands", lab: "isa-machines",
      html: `
<p>Every ISA must answer one question: when the program says "add", where are the two values? There are four common answers. Here is <strong>C = A + B</strong> with A = 7 and B = 5 on each.</p>
<div class="scroll"><table>
<thead><tr><th scope="col">Stack</th><th scope="col">Accumulator</th><th scope="col">Register-memory</th><th scope="col">Load-store</th></tr></thead>
<tbody>
<tr><td><code>PUSH A</code></td><td><code>Load A</code></td><td><code>Load R1, A</code></td><td><code>Load R1, A</code></td></tr>
<tr><td><code>PUSH B</code></td><td><code>Add B</code></td><td><code>Add R1, B</code></td><td><code>Load R2, B</code></td></tr>
<tr><td><code>ADD</code></td><td><code>Store C</code></td><td><code>Store C, R1</code></td><td><code>Add R1, R1, R2</code></td></tr>
<tr><td><code>POP C</code></td><td></td><td></td><td><code>Store C, R1</code></td></tr>
</tbody></table></div>
<ul>
<li><mark class="s" data-why="Machine type 1."><strong>Stack.</strong></mark> ADD names <mark class="u" data-why="Only a stack machine has an ADD with no operands. This is how you recognise it.">no operand</mark>. It removes the top two values (7 and 5) and pushes 12. The stack is <mark class="p" data-why="How a stack works. First in, first out is a queue.">last in, first out</mark>.</li>
<li><mark class="s" data-why="Machine type 2. MARIE is this type."><strong>Accumulator.</strong></mark> One operand and the result are <mark class="u" data-why="Implicit is the clue word for an accumulator machine. The instruction does not write AC.">implicitly in one register, the AC</mark>. The instruction names only the other operand. MARIE works this way.</li>
<li><mark class="s" data-why="Machine type 3. x86 is this type."><strong>Register-memory.</strong></mark> The program names registers, and an arithmetic instruction may also read <mark class="u" data-why="The clue for register-memory: arithmetic can read memory directly.">one operand from memory</mark>. x86 allows this.</li>
<li><mark class="s" data-why="Machine type 4. ARM and MIPS are this type."><strong>Load-store</strong></mark> (also called register-register). Arithmetic <mark class="p" data-why="What load-store arithmetic can use.">uses registers only</mark>. <mark class="u" data-why="The clue for load-store: nothing else may touch memory.">Only load and store</mark> touch memory. ARM and MIPS work this way.</li>
</ul>
<h3>Trace the stack with care</h3>
<p>For A = 9, B = 4: <code>PUSH A</code>, <code>PUSH B</code>, <code>SUB</code>. The top is 4 and 9 is below it. The usual rule is (value below) minus (top), so the result is 9 − 4 = <mark class="n" data-why="9 − 4, not 4 − 9. The value below the top comes first.">5</mark>. The order does not matter for ADD. It does for SUB.</p>
<div class="note trap"><b>Trap.</b> "Each arithmetic instruction names three registers" describes <mark class="t" data-why="Three registers in one instruction is the picture of load-store. An accumulator has one.">load-store</mark>, not an accumulator. "First in, first out" describes a queue. No machine in this list uses it.</div>
<p>In the lab, change the expression and predict which machine needs the most instructions before you run it.</p>`
    },
    {
      id: "cost", title: "Instruction count, memory traffic and registers",
      html: `
<p><mark class="s" data-why="The term being defined."><strong>Code density</strong></mark> means <mark class="p" data-why="What it measures.">how much work fits in each byte of program</mark>. High density means <mark class="u" data-why="What high density means. It is about size, not speed.">a smaller program</mark>. <mark class="s" data-why="The term being defined."><strong>Memory traffic</strong></mark> means <mark class="p" data-why="What it measures.">how much moves between the CPU and memory</mark>, <mark class="u" data-why="Many people forget that fetching instructions is traffic too.">both instructions and data</mark>.</p>
<p>To compare the four programs for C = A + B we need instruction sizes. Use a simple model: opcode 1 byte, memory address 2 bytes, one register field 1 byte, three register fields together 2 bytes.</p>
<div class="scroll"><table>
<thead><tr><th scope="col">Machine</th><th scope="col">Instructions</th><th scope="col">Code bytes</th><th scope="col">Data accesses</th></tr></thead>
<tbody>
<tr><td>Stack</td><td>4</td><td>3 + 3 + 1 + 3 = 10</td><td>3</td></tr>
<tr><td>Accumulator</td><td>3</td><td>3 + 3 + 3 = 9</td><td>3</td></tr>
<tr><td>Register-memory</td><td><mark class="n" data-why="Fewer, because Add reads B from memory by itself.">3</mark></td><td>4 + 4 + 4 = 12</td><td>3</td></tr>
<tr><td>Load-store</td><td><mark class="n" data-why="One more, because each value needs its own load.">4</mark></td><td>4 + 4 + 3 + 4 = 15</td><td>3</td></tr>
</tbody></table></div>
<p>Compare the last two rows. Register-memory puts a memory read inside Add, so it needs <mark class="u" data-why="The advantage of register-memory over load-store.">fewer instructions</mark> and has higher code density than load-store. The price is harder decoding and an Add whose time depends on memory.</p>
<div class="note trap"><b>Trap.</b> Fewer instructions does not mean <mark class="t" data-why="The values still come from memory, so there are always some data accesses.">zero memory traffic</mark>. A, B and C are still in memory, so all four machines make 3 data accesses here.</div>
<h3>Why modern processors use general-purpose registers</h3>
<p>Now use a value twice: D = (A + B) × (A − C). The accumulator must save a partial result in memory and read it back. It makes 7 data accesses. A load-store program keeps A in a register and makes only <mark class="n" data-why="Down from 7, because A stays in a register and is used twice.">4</mark>.</p>
<ul>
<li>Registers are inside the processor, so they are much faster than main memory.</li>
<li>A value in a register can be used again without another memory read. This <mark class="u" data-why="The main reason for many registers. Exam choices use this phrase.">reduces memory traffic</mark>.</li>
<li>Any register can hold any variable, so a <mark class="u" data-why="Registers without special jobs are easy for a compiler to assign.">compiler</mark> can assign them well.</li>
<li>A register name is short. For 32 registers it needs 5 bits. A memory address needs many more.</li>
</ul>
<p>Registers also have a cost. Their fields use space in each instruction, and the compiler has to decide which values stay in them.</p>`
    },
    {
      id: "styles", title: "CISC, RISC and EPIC",
      html: `
<p>These are three design styles. The exam compares them on two points: the length of instructions, and who does the hard work of scheduling.</p>
<div class="scroll"><table>
<thead><tr><th scope="col"></th><th scope="col"><mark class="s" data-why="Style 1. C is for complex.">CISC</mark></th><th scope="col"><mark class="s" data-why="Style 2. R is for reduced.">RISC</mark></th><th scope="col"><mark class="s" data-why="Style 3. E is for explicit: the program says what can run together.">EPIC</mark></th></tr></thead>
<tbody>
<tr><td>Name</td><td>Complex Instruction Set Computer</td><td>Reduced Instruction Set Computer</td><td>Explicitly Parallel Instruction Computing</td></tr>
<tr><td>Length</td><td><mark class="u" data-why="The mark of CISC. x86 is the example to remember.">Variable</mark> (x86: 1 to 15 bytes)</td><td><mark class="u" data-why="The mark of RISC. Usually matters, because there are exceptions.">Usually fixed</mark> (MIPS: 4 bytes)</td><td><mark class="u" data-why="The mark of EPIC: several instructions packed together in one fixed size.">Fixed bundles</mark> (Itanium: 128 bits)</td></tr>
<tr><td>Why</td><td>Small code</td><td>Simple, fast decoding</td><td>Parallel work is marked in the code</td></tr>
<tr><td>Memory access</td><td>Arithmetic may use memory</td><td>Load and store only</td><td>Load and store only</td></tr>
<tr><td>Who schedules parallel work</td><td>Hardware, at run time</td><td>Hardware, at run time, in fast modern chips</td><td><mark class="u" data-why="Only EPIC moves this work to software. The other two use hardware.">The compiler</mark>, before the program runs</td></tr>
<tr><td>Example</td><td>x86</td><td>ARM, MIPS</td><td>Itanium (IA-64)</td></tr>
</tbody></table></div>
<h3>Why length matters</h3>
<p>With fixed 4-byte instructions, instruction number 10 (counting from 0) starts at byte 10 × 4 = 40. The decoder knows this at once. With variable lengths, it must work out the size of each instruction before it knows where the next one starts.</p>
<h3>Inside an EPIC bundle</h3>
<div class="note calc"><b>Itanium bundle.</b> 3 instructions × 41 bits + a 5-bit template = 123 + 5 = <mark class="n" data-why="Three instructions of 41 bits plus a 5-bit template.">128</mark> bits. The template says which kind of unit each slot needs. It also marks a <em>stop</em>, the place where later instructions depend on earlier ones.</div>
<p>The compiler studies the dependences and writes these marks. The processor can then issue independent instructions together without a large dependence check of its own.</p>
<div class="note trap"><b>Two comparisons, two answers.</b> In many books, RISC against CISC says that RISC gives <mark class="t" data-why="This is true against CISC. When EPIC is also in the question, the compiler answer belongs to EPIC.">more work to the compiler</mark>, because simple instructions must be combined. When EPIC joins the comparison, RISC and CISC go together: both use complex hardware, such as microcode or out-of-order execution, to schedule at run time. EPIC moves that job to the compiler. Read which machines the question compares.</div>
<p>The labels describe the design, not a speed ranking. A RISC instruction can take several cycles, and an x86 chip can split its instructions into simple internal steps.</p>`
    },
    {
      id: "overlap", title: "Which operations can overlap",
      html: `
<p><mark class="s" data-why="What the rule is about.">Two operations</mark> can <mark class="p" data-why="This is called overlap or parallel work.">run at the same time</mark> if <mark class="u" data-why="The test to use on any pair. If this is true, they can overlap.">neither one needs the other's result</mark>. If one needs a result that is not ready, there is a <mark class="s" data-why="The name for one operation that needs the result of another.">dependence</mark>, and it must wait.</p>
<pre>1  A = B + C
2  D = E - F
3  G = A + D</pre>
<ol>
<li>Write what each statement produces: 1 makes A, 2 makes D, 3 makes G.</li>
<li>Look for those names on the right side of later statements. Statement 3 reads A and D.</li>
<li>So <mark class="n" data-why="Neither reads what the other produces.">1 and 2</mark> can overlap. Statement 3 waits for both.</li>
</ol>
<div class="note calc"><b>Count the time.</b> If each operation takes one step, the order 1, 2, 3 takes 3 steps. With overlap it takes <mark class="n" data-why="One step for the pair, one step for statement 3.">2</mark>: first 1 and 2 together, then 3.</div>
<h3>Two cases that confuse people</h3>
<ul>
<li><strong>Shared input.</strong> P = A + B and Q = A − C both read A. Reading does not change A, so they <mark class="t" data-why="Sharing an input looks like a conflict. Reading does not change A, so both can run.">can overlap</mark>.</li>
<li><strong>Chain.</strong> P = A + B, Q = P + C, R = Q + D. R never mentions P, but it needs Q and Q needs P. Nothing overlaps, so this takes 3 steps.</li>
</ul>
<p>An EPIC compiler writes this grouping into the program. Independent does not mean certain to overlap: the processor also needs a free execution unit for each operation, and the inputs must have arrived.</p>
<p>The same idea returns in pipelining. There, a read that comes too soon after a write is called a read-after-write hazard.</p>`
    },
    {
      id: "cputime", title: "CPU time and the exam twists",
      html: `
<p>To compare two processors, run the same work on both and compare the time. Three factors decide it.</p>
<div class="note calc"><b>Formula.</b> CPU time = <mark class="n" data-why="The formula to know. More of the first two is slower, a higher clock rate is faster.">instruction count × CPI ÷ clock rate</mark>. <mark class="s" data-why="The middle factor of the formula.">CPI</mark> is the <mark class="p" data-why="What CPI means. Lower is better.">average cycles per instruction</mark>.</div>
<h3>Worked comparison</h3>
<div class="scroll"><table>
<thead><tr><th scope="col">Processor</th><th scope="col">Instructions</th><th scope="col">CPI</th><th scope="col">Clock</th><th scope="col">Cycles</th><th scope="col">Time</th></tr></thead>
<tbody>
<tr><td>X</td><td>100 million</td><td>4</td><td>2 GHz</td><td>400 million</td><td>400 ÷ 2 = 200 ms</td></tr>
<tr><td>Y</td><td>150 million</td><td>2</td><td>2 GHz</td><td>300 million</td><td>300 ÷ 2 = <mark class="n" data-why="The faster one, although it runs more instructions.">150 ms</mark></td></tr>
</tbody></table></div>
<p>Y runs 50% more instructions and still wins. It is 200 ÷ 150 = 1.33 times faster. This is the usual RISC argument: more instructions, but fewer cycles for each.</p>
<div class="note must"><b>Shortcut.</b> 1 GHz is 1 million cycles in one millisecond. So <mark class="n" data-why="Saves you from writing all the zeros.">million cycles ÷ GHz = milliseconds</mark>.</div>
<p>A program with fewer instructions can still be slower. Two reasons: a higher average CPI, or a lower clock rate. A load that misses in the cache, for example, takes many extra cycles and raises the average.</p>
<h3>How the exam twists this topic</h3>
<ul>
<li>A true fact about the wrong machine. "Memory cannot be used by arithmetic" is true for load-store and false for an accumulator.</li>
<li>Swapped lengths. The style with variable-length instructions is <mark class="t" data-why="A common swap in the choices. Variable length belongs to CISC, not RISC.">CISC</mark>. RISC is usually fixed.</li>
<li>Absolute words. "Zero traffic", "no compiler needed" and "removes the control unit" are signs of a wrong choice.</li>
<li>Faster clock presented as a faster computer. Without instruction count and CPI, <mark class="t" data-why="A faster clock can still lose if the CPI or the instruction count is higher.">the clock alone proves nothing</mark>.</li>
</ul>`
    }
  ],
  cheat: [
    `<mark class="s" data-why="Instruction set architecture.">ISA</mark> = <mark class="p" data-why="The definition to choose.">the interface (contract) between hardware and software</mark>. It says <mark class="u" data-why="The ISA.">what</mark>, the microarchitecture says <mark class="u" data-why="The circuits.">how</mark>.`,
    `<mark class="s" data-why="A program can see or name it.">In the ISA</mark>: instructions and formats, data types, registers, addressing modes, control flow. <mark class="s" data-why="It only changes speed, power or cost.">Not in it</mark>: <mark class="t" data-why="Real computer parts, so they look right in a list.">disk, cache size, clock, pipeline depth</mark>.`,
    `<mark class="s" data-why="For the machine.">Opcode</mark> = <mark class="p" data-why="What to do.">operation bits</mark>. <mark class="s" data-why="Second part of the instruction.">Operand</mark> = <mark class="p" data-why="With what.">data, register or address</mark>. <mark class="s" data-why="For people.">Mnemonic</mark> = <mark class="p" data-why="Such as ADD.">readable name of an opcode</mark>.`,
    `<mark class="s" data-why="A worked example.">MARIE word 1123 hex</mark> = <mark class="p" data-why="First digit, then the last three.">opcode 1 (Load) + address 123</mark>. Fields: <mark class="n" data-why="Opcode bits plus address bits.">4 + 12 = 16 bits</mark>.`,
    `<mark class="s" data-why="The version in most books.">Cycle, short</mark>: <mark class="p" data-why="Learn the order.">fetch, decode, execute, store</mark>. <mark class="s" data-why="The version from class.">Handout</mark>: fetch instruction, decode, fetch operand, execute, save result, select next.`,
    `<mark class="s" data-why="Type 1.">Stack</mark>: <mark class="u" data-why="Only this type has a bare ADD.">0 operands named</mark>. <mark class="s" data-why="Type 2, like MARIE.">Accumulator</mark>: <mark class="u" data-why="The instruction does not write it.">AC is implicit</mark>. <mark class="s" data-why="Type 3, like x86.">Register-memory</mark>: <mark class="u" data-why="Arithmetic can read memory.">one operand may be in memory</mark>. <mark class="s" data-why="Type 4, like ARM and MIPS.">Load-store</mark>: <mark class="u" data-why="Only load and store touch memory.">registers only</mark>.`,
    `<mark class="s" data-why="The example for comparing machines.">C = A + B</mark>: <mark class="n" data-why="Stack and load-store move each value separately.">stack 4 instructions, accumulator 3, register-memory 3, load-store 4</mark>. Data accesses: <mark class="n" data-why="A, B and C are always in memory.">3 on each</mark>.`,
    `<mark class="s" data-why="The x86 type.">Register-memory</mark> beats load-store on <mark class="u" data-why="Add reads memory by itself, so there is one instruction less.">instruction count and code density</mark>.`,
    `<mark class="s" data-why="Registers without a special job.">General-purpose registers</mark>: fast, flexible, <mark class="u" data-why="A value can be used again without a memory read.">less memory traffic</mark>, easy for a <mark class="u" data-why="Any register can hold any variable.">compiler</mark> to allocate.`,
    `<mark class="s" data-why="Complex.">CISC</mark> <mark class="u" data-why="The clue for CISC.">variable</mark> length (x86). <mark class="s" data-why="Reduced.">RISC</mark> usually <mark class="u" data-why="The clue for RISC.">fixed</mark> length (ARM, MIPS). <mark class="s" data-why="Explicitly parallel.">EPIC</mark> <mark class="u" data-why="The clue for EPIC.">fixed 128-bit bundles</mark> (Itanium): <mark class="n" data-why="Three instructions plus a template.">3 × 41 + 5</mark>.`,
    `<mark class="s" data-why="On the same side here.">CISC and RISC</mark> schedule in <mark class="u" data-why="While the program runs.">hardware</mark>. <mark class="s" data-why="The different one.">EPIC</mark> schedules in <mark class="u" data-why="Before the program runs.">the compiler</mark>.`,
    `<mark class="s" data-why="The fair way to compare two processors.">CPU time</mark> = <mark class="n" data-why="All three count. The clock alone proves nothing.">instruction count × CPI ÷ clock rate</mark>. <mark class="n" data-why="A shortcut that saves zeros.">Million cycles ÷ GHz = ms</mark>.`
  ],
  cards: [
    ["What is the role of an ISA?", "It is the interface between hardware and software. It defines what programs can ask the processor to do."],
    ["What is the difference between an ISA and a microarchitecture?", "The ISA says what each instruction does. The microarchitecture is how one chip carries it out."],
    ["Name five things an ISA defines.", "The instruction set and formats, data types, registers, addressing modes and control flow."],
    ["Is cache size part of the ISA?", "No. It changes speed, not the result of a correct program."],
    ["What does the opcode tell the processor?", "Which operation to perform."],
    ["What is a mnemonic?", "A readable short name for an opcode, such as ADD or LOAD."],
    ["What is an operand?", "The data, register or address that an instruction works on."],
    ["Split the MARIE word 1123 hex.", "Opcode 1 (Load) and address 123 hex. It copies the word at 123 into AC."],
    ["How many operations can a 4-bit opcode name?", "2<sup>4</sup> = 16."],
    ["Give the short form of the instruction cycle.", "Fetch, decode, execute, and then store (write back)."],
    ["Give the six stages in the handout.", "Fetch instruction, decode, fetch operand, execute, save result, select next instruction."],
    ["Which register holds the address of the next instruction?", "The program counter (PC). The instruction register (IR) holds the current instruction."],
    ["Where does the result of MARIE's Add X go?", "Into AC. Memory changes only when a Store runs."],
    ["Where does a stack machine's ADD find its operands?", "In the top two places of the stack. It removes both and pushes the sum."],
    ["What marks an accumulator machine?", "One operand and the result are implicitly in a single register, the AC."],
    ["Register-memory or load-store: which lets Add read memory?", "Register-memory. In load-store, only load and store instructions touch memory."],
    ["How many instructions does C = A + B need on each machine?", "Stack 4, accumulator 3, register-memory 3, load-store 4."],
    ["What does high code density mean?", "The program needs fewer bytes for the same work."],
    ["Why do modern processors use general-purpose registers?", "They are fast, hold any variable, cut memory traffic, and compilers can allocate them well."],
    ["What does an accumulator machine do with a second partial result?", "It stores it in memory and reads it back later, because it has only one working register."],
    ["Compare instruction length in CISC, RISC and EPIC.", "CISC is variable, RISC is usually fixed, EPIC uses fixed-length bundles."],
    ["What is inside a 128-bit Itanium bundle?", "Three 41-bit instructions and a 5-bit template that describes the units and the stops."],
    ["Who schedules parallel instructions in EPIC?", "The compiler, before the program runs."],
    ["Give one example each of CISC, RISC and EPIC.", "x86 is CISC. ARM and MIPS are RISC. Itanium (IA-64) is EPIC."],
    ["When can two operations overlap?", "When neither needs the other's result, and the hardware has units free for both."],
    ["Do X = A + B and Y = A − C block each other?", "No. They only read the same input, and reading does not change it."],
    ["State the CPU time formula.", "CPU time = instruction count × average CPI ÷ clock rate."],
    ["Fewer instructions but slower. Give two possible reasons.", "A higher average CPI, or a lower clock rate."]
  ],
  quiz: [
    { q: "A company sells a new processor with a deeper pipeline and a larger cache. Old programs run on it without any change. What stayed the same?",
      c: ["The microarchitecture", "The clock frequency", "The ISA", "The cache design"], a: 2,
      why: "Old programs only depend on the contract: the same instructions, registers and formats. The new pipeline and cache are changes below that line.",
      not: ["Pipeline and cache are part of the microarchitecture, and both changed.", "Programs do not depend on the clock rate, so it could change freely.", "", "The question says that the cache became larger."] },
    { q: "Which change would break programs that already exist for an ISA?",
      c: ["Removing a register that programs can name", "Doubling the size of the data cache on the chip", "Raising the clock from 2 GHz to 3 GHz", "Adding a second ALU for arithmetic"], a: 0,
      why: "A program that names the missing register asks for something the hardware no longer offers. The other changes are not visible in the results.",
      not: ["", "A larger cache changes speed only.", "A faster clock changes speed only.", "An extra ALU helps the hardware overlap work. Programs do not name it."] },
    { q: "AC holds 9 and memory address 120 hex holds 4. MARIE runs the word 4120 hex. What is the result? (Opcode 4 is Subt.)",
      c: ["AC = 13", "AC = 4", "M[120] = 5", "AC = 5"], a: 3,
      why: "The first hex digit, 4, is the opcode for Subt. The address is 120. So AC becomes 9 − 4 = 5.",
      not: ["That is 9 + 4, which would need opcode 3 (Add).", "That would be a Load, opcode 1.", "Subt writes its result to AC. Memory does not change.", ""] },
    { q: "A programmer types <code>Subt X</code>. In memory, the top four bits of that instruction are 0100. Which names are correct?",
      c: ["Subt is the opcode and 0100 is the operand", "Subt is the mnemonic and 0100 is the opcode", "Subt is the operand and 0100 is the mnemonic", "Subt is the opcode and 0100 is the address"], a: 1,
      why: "The readable name is the mnemonic. The bits that select the operation are the opcode.",
      not: ["The word a person types is the mnemonic, and 0100 selects the operation.", "", "The operand is X, the thing the instruction works on.", "The address is in the other 12 bits."] },
    { q: "An instruction has a 6-bit opcode and three 5-bit register fields. What is the largest number of operations and registers it can name?",
      c: ["64 operations, 32 registers", "32 operations, 64 registers", "6 operations, 15 registers", "12 operations, 10 registers"], a: 0,
      why: "A field of n bits has 2<sup>n</sup> patterns. 2<sup>6</sup> = 64 operations. Each register field is 5 bits, so 2<sup>5</sup> = 32 registers.",
      not: ["", "The two results are swapped.", "This counts bits. It does not count the patterns that the bits can form.", "This multiplies by 2. The rule is 2 to the power n."] },
    { q: "MARIE is running Add X with AC = 7 and M[X] = 5. The value 5 is already in the CPU, but the ALU has not added yet. Which stage has just finished?",
      c: ["Fetch instruction", "Decode", "Fetch operand", "Save result"], a: 2,
      why: "Reading M[X] into the CPU is the fetch operand stage. The next stage, execute, adds 7 and 5.",
      not: ["This stage brings in the instruction word, not the value 5.", "Decode finds the address of X. It does not read the data.", "", "Saving comes after the ALU has made the sum."] },
    { q: "In MARIE, the instruction at address 200 hex is <code>Jump 350</code>. Which address is fetched next, and which stage settles it?",
      c: ["201, in decode", "200, in execute", "351, in save result", "350, in select next instruction"], a: 3,
      why: "Without a jump the next address would be 201. The jump replaces it with 350, and choosing the next address is the last stage in the handout.",
      not: ["201 is the next address only when nothing changes the order.", "Address 200 holds the jump itself. Fetching it again would loop forever.", "A jump goes to the named address, not to one word after it.", ""] },
    { q: "What is on top of the stack at the end? (SUB is the value below the top minus the top.)",
      code: "PUSH 10\nPUSH 4\nSUB\nPUSH 3\nMUL",
      c: ["−18", "18", "−2", "9"], a: 1,
      why: "SUB gives 10 − 4 = 6. Then 3 is pushed, and MUL gives 6 × 3 = 18.",
      not: ["This uses 4 − 10. The value pushed first is on the left.", "", "This is 10 − (4 × 3). SUB runs before 3 is on the stack.", "This adds 3 to 6. The last instruction is MUL."] },
    { q: "On which machine does the arithmetic instruction need no operand field at all?",
      c: ["Stack", "Accumulator", "Register-memory", "Load-store"], a: 0,
      why: "A stack ADD always uses the top two values, so there is nothing to name.",
      not: ["", "Add still names one operand. Only the AC is implicit.", "Add names a register and a second operand.", "Add names its registers, often three of them."] },
    { q: "Which style of machine can run this program for C = A + B?",
      code: "Load  R1, A\nAdd   R1, B\nStore C, R1",
      c: ["Stack", "Accumulator", "Load-store", "Register-memory"], a: 3,
      why: "The Add names a register (R1) and also reads B straight from memory. Only register-memory allows both.",
      not: ["A stack machine uses PUSH and POP, and its ADD names nothing.", "An accumulator program does not name R1. The AC is implicit.", "Load-store does not let Add read B from memory. It would load B first.", ""] },
    { q: "P, Q and S are in memory. How many instructions does a load-store machine with three-register arithmetic need for X = P + Q − S, with X stored in memory?",
      c: ["4", "5", "6", "8"], a: 2,
      why: "Three loads (P, Q, S), two arithmetic instructions and one store: 3 + 2 + 1 = 6.",
      not: ["4 is the count for register-memory or accumulator, where arithmetic can read memory.", "This leaves out one instruction. Often the final store is forgotten.", "", "Only one store is needed. The partial result stays in a register."] },
    { q: "An accumulator machine works out Z = (A + B) × (A − C). Why does it use memory more than a load-store machine does?",
      c: ["It cannot subtract, so it must add twice", "It must keep one partial result in memory", "Its instructions cannot name a memory address", "Its AC is too narrow to hold the final product"], a: 1,
      why: "There is one working register. While the second bracket is calculated, the first result has to wait in memory and be read back.",
      not: ["Accumulator machines can subtract. MARIE has Subt.", "", "Each instruction names one memory address. That is how it finds the second operand.", "The width of AC is not the issue. The number of registers is."] },
    { q: "In a simple encoding, the opcode takes 1 byte, a memory address 2 bytes and a register field 1 byte. How long is this program?",
      code: "Load  R1, A\nAdd   R1, B\nStore C, R1",
      c: ["9 bytes", "10 bytes", "12 bytes", "15 bytes"], a: 2,
      why: "Each instruction has an opcode, one register and one address: 1 + 1 + 2 = 4 bytes. Three instructions take 12 bytes.",
      not: ["9 leaves out the register field. That is the accumulator version.", "10 is the size of the stack version: 3 + 3 + 1 + 3.", "", "15 is the load-store version, which has four instructions."] },
    { q: "Which statement is a real cost of having many general-purpose registers?",
      c: ["Each register name uses bits in the instruction", "Registers are slower to read than main memory", "Compilers cannot place variables in registers", "Registers must be refreshed like DRAM cells"], a: 0,
      why: "With 32 registers, every register field takes 5 bits. A three-register instruction spends 15 bits on names.",
      not: ["", "Registers are the fastest storage in the machine.", "Placing variables in registers is a normal job of a compiler.", "Refresh is needed by DRAM. Registers do not need it."] },
    { q: "A decoder wants to start on several instructions in the same cycle. Which format makes this hardest?",
      c: ["Every instruction is 4 bytes", "Every bundle is 16 bytes", "Every instruction is one word", "Instructions are 1 to 15 bytes"], a: 3,
      why: "With variable length, the start of the second instruction is unknown until the length of the first is found.",
      not: ["With 4 bytes each, the starts are 0, 4, 8 and so on.", "Fixed bundles also start at known places.", "One word each is a fixed length, so every start is known.", ""] },
    { q: "An Itanium bundle has 128 bits and holds three 41-bit instructions. What are the bits that are left?",
      c: ["Parity bits that detect errors in memory", "A template: unit types and stops", "The address of the next bundle", "The privilege level of the program"], a: 1,
      why: "128 − 3 × 41 = 5 bits. This template tells the processor which unit each slot needs and where a dependence stops the group.",
      not: ["Error checking is not the purpose of these bits.", "", "Five bits are far too few for an address, and the next bundle follows in order.", "Privilege is a state of the processor. It is not stored in each bundle."] },
    { q: "On an EPIC machine, who decides that two instructions are safe to issue together?",
      c: ["The operating system, when it loads the program", "The user, by choosing a faster clock setting", "The compiler, before the program runs", "The control unit, by comparing registers at run time"], a: 2,
      why: "Explicitly parallel means that the grouping is already written in the machine code. The compiler wrote it.",
      not: ["The operating system loads the bundles. It does not analyse dependences.", "Clock speed has no effect on which instructions are independent.", "", "Checking at run time is how out-of-order CISC and RISC chips work."] },
    { q: "Each statement takes one step and there are enough units. What is the smallest number of steps?",
      code: "1  P = A + B\n2  Q = A - C\n3  R = P * D\n4  S = Q + R",
      c: ["1 step", "2 steps", "3 steps", "4 steps"], a: 2,
      why: "Statements 1 and 2 run together. Statement 3 needs P, so it runs in step 2. Statement 4 needs R, so it runs in step 3.",
      not: ["Statement 3 needs P, so not everything can start together.", "Statement 4 needs R, and R is only ready after step 2.", "", "This ignores the overlap of statements 1 and 2."] },
    { q: "Can X = A + B and Y = A − C run at the same time?",
      c: ["Yes, sharing an input is not a dependence", "No, both statements need A at the same time", "No, Y must wait for the value of X", "Yes, but only on a machine that uses a stack"], a: 0,
      why: "Neither statement needs the result of the other. Reading A does not change it.",
      not: ["", "Two reads of the same value do not conflict in the data.", "Y reads A and C. It never reads X.", "On a stack machine it is harder, because both would use the top of one stack."] },
    { q: "A program runs 50 million instructions with an average CPI of 3 on a 1.5 GHz processor. What is the CPU time?",
      c: ["10 ms", "100 ms", "225 ms", "1,000 ms"], a: 1,
      why: "50 million × 3 = 150 million cycles. 150 ÷ 1.5 = 100 ms.",
      not: ["This is ten times too small. Check the units: 1.5 GHz is 1.5 million cycles per ms.", "", "This multiplies by 1.5. A faster clock must make the time shorter.", "This is ten times too large. 1 second would allow 1,500 million cycles."] },
    { q: "Both processors run at 2 GHz. X runs 8 million instructions at CPI 5. Y runs 12 million at CPI 2. Which statement is true?",
      c: ["X is faster, because it runs fewer instructions", "They tie, because the clock rate is the same", "Y is 1.5 times faster, because 12 ÷ 8 = 1.5", "Y is about 1.67 times faster"], a: 3,
      why: "X: 40 million cycles, 20 ms. Y: 24 million cycles, 12 ms. 20 ÷ 12 = 1.67.",
      not: ["X has fewer instructions, but each takes more cycles: 40 million against 24 million.", "Equal clocks leave the cycle count to decide, and the cycle counts differ.", "12 ÷ 8 compares instruction counts only. It leaves out CPI.", ""] },
    { q: "A new compiler cuts the instruction count by 20%, but the average CPI rises from 2 to 2.5. The clock does not change. What happens to CPU time?",
      c: ["No change", "20% shorter", "25% longer", "5% longer"], a: 0,
      why: "New time ÷ old time = 0.8 × (2.5 ÷ 2) = 0.8 × 1.25 = 1. The gain and the loss cancel.",
      not: ["", "This counts the saved instructions but not the higher CPI.", "This counts the higher CPI but not the saved instructions.", "This adds −20% and +25%. The factors multiply, they do not add."] }
  ],
  ps: [
    { n: "II-1", q: "In a computer system, what is the role of the instruction set architecture (ISA)?",
      c: ["It manages network communication rules", "It is the interface between hardware and software", "It fixes the screen resolution and display output", "It limits the power used by the cooling fans"], a: 1,
      why: "The ISA defines the instructions, registers and formats that software may use and that hardware must carry out. Both sides meet there.",
      not: ["Network rules are protocols, handled by network software and hardware.", "", "Display output is handled by the graphics hardware and its driver.", "Fan and power limits are physical design. Programs never see them in the ISA."] },
    { n: "II-2", q: "Which one is NOT normally a component of an ISA?",
      c: ["The instruction set", "Disk storage", "Data types", "Addressing modes"], a: 1,
      why: "A disk is a storage device outside the processor. The other three are things a program needs to know in order to form an instruction.",
      not: ["The set of instructions is the centre of the ISA.", "", "The ISA defines which kinds of values the instructions work on.", "The ISA defines how an instruction finds its operand."],
      trap: "The word NOT changes the task. Three choices are correct parts, and you must pick the other one." },
    { n: "II-3", q: "Which part of a machine instruction selects the operation, and what are its readable short names in assembly called?",
      c: ["Operand; registers", "Immediate field; addressing modes", "Opcode; mnemonics", "Instruction register; buses"], a: 2,
      why: "The opcode bits select the operation. Names such as ADD and LOAD are mnemonics for those bits.",
      not: ["An operand is what the operation works on, and registers are places that hold data.", "An immediate field holds a constant, and an addressing mode is a way to find an operand.", "", "The instruction register holds a whole instruction inside the CPU, and a bus carries signals."],
      trap: "The PDF prints the choices in two columns, so read the letters: the opcode choice is c." },
    { n: "II-4", q: "What is the standard order of the stages in a basic instruction cycle?",
      c: ["Decode, fetch, execute, store", "Fetch, execute, decode, store", "Fetch, decode, execute, store", "Execute, store, fetch, decode"], a: 2,
      why: "The instruction must be fetched before it can be decoded, and decoded before it can be executed. The result is stored (written back) at the end. The handout's six-stage form is: fetch instruction, decode, fetch operand, execute, save result, select next instruction.",
      not: ["There is nothing to decode until the word has been fetched.", "The control unit cannot execute an operation it has not identified yet.", "", "A cycle starts by fetching. Execute and store need an instruction first."],
      trap: "The PDF prints no choices for this item. These four are written for practice, so be able to write the sequence from memory: fetch, decode, execute, store (write back)." },
    { n: "II-5", q: "Which feature is typical of an accumulator architecture?",
      c: ["Each ALU instruction names three registers", "One operand and/or the result is implicitly in a single register", "Arithmetic instructions cannot refer to memory", "Operands are always taken in first in, first out order"], a: 1,
      why: "The accumulator (AC) is never written in the instruction. Add X means AC ← AC + M[X], as in MARIE.",
      not: ["A load-store machine names a register for each operand and for the result. An accumulator machine does not name its register, because it is always AC.", "", "On an accumulator machine, Add X reads memory. On a load-store machine only load and store do.", "First in, first out is a queue. Even a stack machine is last in, first out."] },
    { n: "II-6", q: "What does a register-memory architecture usually do better than a load-store architecture?",
      c: ["Its decoding is simpler and its instructions have a fixed length", "It has more general-purpose registers on the chip", "It needs fewer instructions for a program (higher code density)", "It makes no memory accesses while running"], a: 2,
      why: "An arithmetic instruction can read an operand from memory, so a separate load disappears. C = A + B takes 3 instructions and not 4.",
      not: ["Load-store instructions are regular, so they are easy to decode. Register-memory instructions are more varied.", "The number of registers is a separate choice, and load-store machines often have more.", "", "Its arithmetic can read memory directly, so it certainly makes memory accesses."],
      trap: "Choice a is a true advantage, but of the other machine. Check which machine the question asks about." },
    { n: "II-7", q: "Why are nearly all modern desktop, laptop and mobile processors built around general-purpose registers?",
      c: ["Registers are slower than main memory and save power", "Registers hold variables flexibly, cut memory traffic, and compilers can allocate them well", "They remove the need for a control unit", "They keep every program instruction on the chip permanently"], a: 1,
      why: "A value in a register is close and can be used again without a memory read. Any register can hold any variable, which gives the compiler freedom.",
      not: ["Registers are faster than main memory, not slower.", "", "Every processor still needs a control unit to decode and direct instructions.", "Registers hold a few working values. The program itself stays in memory and caches."] },
    { n: "II-8", q: "Which statement correctly compares instruction length and encoding in CISC, RISC and EPIC?",
      c: ["CISC is strictly fixed length, RISC is highly variable, and EPIC has single-byte opcodes", "CISC is variable length for compact code, RISC is typically fixed length for easy decoding, and EPIC uses fixed-length bundles with explicit parallelism flags", "RISC is variable length, while CISC and EPIC are limited to fixed 16-bit instructions", "EPIC uses variable-length macro-instructions, while CISC and RISC need 128-bit bundled packets"], a: 1,
      why: "x86 instructions vary from 1 to 15 bytes. MIPS instructions are all 4 bytes. Itanium packs three instructions and a template into each 128-bit bundle.",
      not: ["CISC and RISC are swapped here.", "", "RISC is the one with fixed length, and x86 is not limited to 16 bits.", "The 128-bit bundle belongs to EPIC, not to CISC and RISC."],
      trap: "Check CISC first. Only one choice says that CISC has variable length." },
    { n: "II-9", q: "How do CISC, RISC and EPIC differ in the balance between hardware complexity and compiler work?",
      c: ["CISC and RISC need very smart compilers to schedule every instruction, while EPIC has a simple compiler and huge decoding hardware", "All three put the same maximum scheduling load on the hardware control unit", "RISC and CISC put more complexity in hardware (microcode, out-of-order engines), while EPIC moves parallel scheduling and dependence analysis to the compiler", "EPIC needs no compiler, while RISC must be programmed by hand in assembly"], a: 2,
      why: "In EPIC the parallel grouping is written into the machine code, so the compiler must find it. Fast CISC and RISC chips find parallel work in hardware while the program runs.",
      not: ["This is the reverse. EPIC is the style that depends on a smart compiler.", "EPIC exists to take this load off the hardware.", "", "EPIC depends on its compiler more than the others, and RISC programs are normally compiled."],
      trap: "Many books say that RISC, compared with CISC alone, gives more work to the compiler. Here the comparison is with EPIC, so RISC and CISC are on the hardware side." }
  ],
  refs: [
    ["The Essentials of Computer Organization and Architecture, chapter 4 sample, Null and Lobur", "https://samples.jbpub.com/9781449600068/00068_CH04_Null3e.pdf"],
    ["In More Depth: Instruction Set Styles, Patterson and Hennessy (code size and memory traffic)", "https://course.ccs.neu.edu/cs3650/ssl/TEXT-CD/Content/COD3e/InMoreDepth/IMD2-Instruction-Set-Styles.pdf"],
    ["Instruction Set Architecture slides, Benjamin C. Lee, Duke University", "https://www.engineering.upenn.edu/~leebcc/teachdir/ece496_spr13/2-isa.pdf"],
    ["Instruction set principles, course notes, Florida State University", "https://www.cs.fsu.edu/~whalley/cda5155/appA.pdf"],
    ["RISC vs. CISC, Stanford University", "https://cs.stanford.edu/people/eroberts/courses/soco/projects/risc/risccisc/"],
    ["The Itanium processor, part 2: Instruction encoding, templates, and stops, Raymond Chen, Microsoft", "https://devblogs.microsoft.com/oldnewthing/20150728-00/?p=90811"],
    ["The performance equation, University of Minnesota Duluth", "https://www.d.umn.edu/~gshute/arch/performance-equation.html"]
  ]
});

/* Topic 4: operating system services and structures. Written from references; the class gave no handout. */
CSC.topic({
  id: "os", n: 4, title: "Operating system services and structures", short: "OS",
  source: "Problem set Part II, items 10 to 20 (no handout; written from references)",
  intro: "What an operating system does for programs, how a program asks for help through a system call, how source code becomes a running process, and the ways to build a kernel. The exam tests definitions, matching (service, category, structure) and one-line reasons.",

  sections: [
    { id: "what", title: "What an operating system is", html: `
<p>An <mark class="s" data-why="The term this topic defines."><b>operating system</b></mark> (OS) is <mark class="p" data-why="What it is. The key word is between.">the software between the hardware and your programs</mark>. It has two jobs:</p>
<ul>
<li>It is a <mark class="p" data-why="The first of the two jobs. The clue word is share.">resource manager</mark>. It shares the CPU, memory, storage and devices between many programs.</li>
<li>It is a <mark class="p" data-why="The second of the two jobs. The clue is that it hides the details."><b>service provider</b></mark>. It gives programs simple operations, such as "read this file", and hides the hardware details.</li>
</ul>
<p>The core part of the OS is the <mark class="s" data-why="The core of the OS. Many questions are about what is inside it and what is not.">kernel</mark>. It <mark class="p" data-why="What the kernel does all the time.">stays in memory from boot to shutdown</mark> and has <mark class="u" data-why="Only the kernel has this. All other software must ask.">full control of the hardware</mark>. Other software falls in two groups:</p>
<div class="scroll"><table>
<thead><tr><th scope="col">Part</th><th scope="col">What it is</th><th scope="col">Examples</th></tr></thead>
<tbody>
<tr><td>Kernel</td><td>The privileged core</td><td>CPU scheduler, memory manager, drivers in many systems</td></tr>
<tr><td>System programs</td><td>Tools that come with the OS but are outside the kernel</td><td>Shell, compiler, file manager, background services (daemons)</td></tr>
<tr><td>Applications</td><td>Programs that solve the user's own tasks</td><td>Browser, game, spreadsheet</td></tr>
</tbody></table></div>
<h3>Program and process</h3>
<p>A <mark class="s" data-why="One of a pair."><b>program</b></mark> is <mark class="p" data-why="Passive is the key word. It does nothing until it is started.">a passive file on the disk</mark>. A <mark class="s" data-why="The active partner of a program. The same file can become several of these.">process</mark> is <mark class="p" data-why="The definition to choose for process.">a program in execution</mark>. If you open the same editor twice, there is 1 program and there are <mark class="n" data-why="One file, opened twice, gives two running copies.">2</mark> processes. For each process the OS keeps a record called the <mark class="s" data-why="The record the OS keeps for each process. A question may list its contents and ask for the name.">process control block (PCB)</mark>. It holds the process ID, the state, the saved registers, memory information and the list of open files.</p>
<div class="note"><b>Example.</b> You press Save in an editor. The editor may not touch the disk. It asks the kernel to write the bytes. The kernel checks permission, chooses free disk blocks, runs the driver, and tells the editor how many bytes were written.</div>
<div class="note trap"><b>Trap.</b> The kernel is <mark class="t" data-why="OS and kernel are used as if they were the same. The shell and the desktop are outside the kernel.">not the whole OS</mark>. The shell and the desktop are normally ordinary programs that run in user mode.</div>` },

    { id: "services", title: "The nine services of an operating system", html: `
<p>Textbooks split OS services in two groups. The first group helps the user or the program. The second group keeps the whole system efficient and safe when many programs share it.</p>
<h3>Services that help users and programs</h3>
<div class="scroll"><table>
<thead><tr><th scope="col">Service</th><th scope="col">What it does</th><th scope="col">Clue words in a question</th></tr></thead>
<tbody>
<tr><td>User interface</td><td>Lets a person give commands: command line, graphical, or touch</td><td>shell, icons, gestures</td></tr>
<tr><td><mark class="s" data-why="The service that starts and ends programs.">Program execution</mark></td><td><mark class="p" data-why="The first part of this service. The clue word is load.">Loads a program into memory</mark>, runs it, and ends it normally or with an error</td><td>load, run, PCB, terminate</td></tr>
<tr><td>I/O operations</td><td>Uses devices for the program, because the program may not use them directly</td><td>printer, keyboard, camera</td></tr>
<tr><td>File management</td><td>Creates, reads, writes, deletes and searches files and directories, and keeps permissions</td><td>file, folder, rename, delete</td></tr>
<tr><td><mark class="s" data-why="The service that lets processes exchange information.">Communication</mark></td><td>Moves information between processes with <mark class="u" data-why="The only two ways to communicate. Another method in a choice is a sign it is wrong.">shared memory or message passing</mark></td><td>processes exchange, network</td></tr>
<tr><td>Error detection</td><td>Notices faults in the CPU, memory, devices or programs, and takes the right action</td><td>fault, parity, out of paper</td></tr>
</tbody></table></div>
<h3>Services that keep the system efficient and safe</h3>
<div class="scroll"><table>
<thead><tr><th scope="col">Service</th><th scope="col">What it does</th><th scope="col">Clue words in a question</th></tr></thead>
<tbody>
<tr><td><mark class="s" data-why="Half of a pair the exam mixes up.">Resource allocation</mark></td><td>Decides <mark class="u" data-why="The clue for allocation: a decision about the future.">who gets</mark> CPU time, memory, storage and devices</td><td>share, assign, several jobs</td></tr>
<tr><td><mark class="s" data-why="The other half of the pair.">Accounting</mark> (also called logging)</td><td>Keeps a record of <mark class="u" data-why="The clue for accounting: a record of the past.">who used how much</mark> of each resource</td><td>track usage, bill, statistics</td></tr>
<tr><td>Protection and security</td><td><mark class="s" data-why="One of a pair."><b>Protection</b></mark> <mark class="p" data-why="What protection does.">controls every access</mark> to resources <mark class="u" data-why="Inside is the clue for protection.">inside the system</mark>. <mark class="s" data-why="The other one of the pair."><b>Security</b></mark> keeps <mark class="u" data-why="Outside is the clue for security.">outsiders</mark> away, for example with passwords.</td><td>permission, login, isolate</td></tr>
</tbody></table></div>
<div class="note calc"><b>Worked example.</b> Three users run jobs on one server. The OS gives them 50%, 30% and 20% of the CPU: this decision is <b>resource allocation</b>. At the end of the day it stores "user 1 used 12 hours, user 2 used 7.2 hours, user 3 used 4.8 hours": this record is <b>accounting</b>. The hours add up to <mark class="n" data-why="A check: 12 + 7.2 + 4.8 must equal the hours in one day.">24</mark>.</div>
<div class="note trap"><b>Trap.</b> Allocation looks forward: it decides who gets a resource. Accounting looks back: it <mark class="t" data-why="Accounting sounds like it controls use. It only writes the record.">only records use</mark>, it does not give or refuse anything.</div>
<p>Names change between books. "File management" and "file-system manipulation" are the same service. "Accounting" is called "logging" in the newest edition of the Silberschatz textbook.</p>` },

    { id: "modes", title: "User mode, kernel mode and the mode bit", html: `
<p>Many programs share one machine. One bad program must not stop the CPU or read another program's data. A rule in a book cannot prevent that. The <b>hardware</b> must refuse. So the CPU has at least two modes. This is called <mark class="s" data-why="The name of the whole idea: the CPU has two modes.">dual-mode operation</mark>.</p>
<div class="scroll"><table>
<thead><tr><td></td><th scope="col">User mode</th><th scope="col">Kernel mode</th></tr></thead>
<tbody>
<tr><th scope="row">Mode bit</th><td><mark class="n" data-why="User is 1. An easy way to remember it: 1 is for the ordinary user, 0 is for the kernel.">1</mark></td><td><mark class="n" data-why="Kernel is 0. Exam choices swap these two bits.">0</mark></td></tr>
<tr><th scope="row">Who runs in it</th><td>Applications, shells, most system programs</td><td>The kernel</td></tr>
<tr><th scope="row">Instructions</th><td>Ordinary ones only</td><td>All, including privileged ones</td></tr>
<tr><th scope="row">Memory</th><td>Only the process's own part</td><td>All memory</td></tr>
<tr><th scope="row">Other names</th><td>Ring 3 on x86</td><td>Supervisor mode, privileged mode, ring 0 on x86</td></tr>
</tbody></table></div>
<p>A <mark class="s" data-why="The kind of instruction that the two modes are made to control.">privileged instruction</mark> is one that the CPU executes <mark class="u" data-why="The word only is the whole definition.">only in kernel mode</mark>. If user code tries it, the hardware does not execute it. It raises an exception, the OS gets control, and the OS normally ends the program.</p>
<div class="cols">
<div><h4>Privileged</h4><ul><li>Halt the CPU</li><li>Change the page tables</li><li>Turn interrupts off</li><li>Set the timer</li><li>Send commands to a device</li></ul></div>
<div><h4>Not privileged</h4><ul><li>Add, compare, jump</li><li>Read and write the program's own memory</li><li>Read the clock</li><li>The trap (system call) instruction</li></ul></div>
</div>
<h3>How the mode changes</h3>
<ol>
<li>The machine boots in <mark class="u" data-why="The machine starts with full power, because the kernel must set everything up first.">kernel mode</mark>. The kernel fills the <b>trap table</b>, a list that tells the hardware where each kernel handler starts.</li>
<li>Before it starts a user program, the kernel switches to user mode.</li>
<li>A <mark class="s" data-why="Way 1 into the kernel."><b>trap</b></mark> (<mark class="u" data-why="The program asks for it on purpose.">system call</mark>), an <mark class="s" data-why="Way 2 into the kernel."><b>exception</b></mark> (<mark class="u" data-why="The program made a mistake.">an error</mark> such as division by zero) or an <mark class="s" data-why="Way 3 into the kernel."><b>interrupt</b></mark> (<mark class="u" data-why="It comes from outside the program.">a signal from a device or the timer</mark>) sets the bit to 0 and jumps to a kernel handler.</li>
<li>The <b>return-from-trap</b> instruction sets the bit to 1 and continues the user program.</li>
</ol>
<div class="note calc"><b>Worked example: the timer.</b> The kernel sets the timer to 10 ms and starts program P. P goes into an endless loop and never makes a system call. After 10 ms the timer interrupts, the mode bit becomes 0, and the kernel can run another program. With a 10 ms timer the kernel gets control at least 1000 / 10 = <mark class="n" data-why="1000 ms divided by 10 ms. The kernel always gets control back.">100</mark> times per second.</div>
<div class="note trap"><b>Trap.</b> A user program <mark class="t" data-why="If a user program could set it, the protection would be useless.">cannot set the mode bit itself</mark>. The trap instruction changes the mode and jumps to a fixed kernel address in one action. So user code never runs with the bit at 0.</div>` },

    { id: "syscalls", title: "System calls, library calls and APIs", lab: "os-syscall", html: `
<p>A <mark class="s" data-why="The most asked term in this topic.">system call</mark> is <mark class="p" data-why="What a system call is.">the interface that a user program uses</mark> to <mark class="u" data-why="The clue in most questions: a request to the kernel.">ask the kernel for a service</mark>. Three terms are easy to mix:</p>
<div class="scroll"><table>
<thead><tr><th scope="col">Term</th><th scope="col">Meaning</th><th scope="col">Example</th></tr></thead>
<tbody>
<tr><td><mark class="s" data-why="Term 1 of 3.">API</mark></td><td><mark class="p" data-why="An API is a list, not code that runs.">The list of functions that a programmer may use</mark>, with their parameters and results</td><td>POSIX API, Windows API, Java API</td></tr>
<tr><td><mark class="s" data-why="Term 2 of 3.">Library call</mark></td><td>A function whose code runs in <mark class="u" data-why="This is the difference from a system call, which runs in kernel mode.">user mode</mark>. It may or may not need the kernel.</td><td><code>strlen()</code> never needs it. <code>printf()</code> uses <code>write()</code>.</td></tr>
<tr><td><mark class="s" data-why="Term 3 of 3.">System call</mark></td><td><mark class="p" data-why="What it is.">A request</mark> that <mark class="u" data-why="Only a system call does this.">enters the kernel with a trap</mark></td><td><code>write()</code>, <code>fork()</code></td></tr>
</tbody></table></div>
<p>Programmers prefer the API for two reasons. It is easier to use. It is also portable: the same C source can be compiled on another system with the same API, although the system call numbers there are different.</p>
<h3>The path of one call</h3>
<ol>
<li>The program calls a library function.</li>
<li>The library puts the <mark class="u" data-why="A number, not an address. This stops a program from jumping anywhere it wants.">system call number</mark> and the parameters in agreed places, usually registers.</li>
<li>It executes the trap instruction. The hardware saves the return point, sets the mode bit to 0 and enters the kernel.</li>
<li>The kernel uses the number as an index in the <mark class="s" data-why="Where the kernel looks up the number to find the right handler.">system call table</mark> and finds the handler.</li>
<li>The handler checks the parameters and permissions, and then does the work.</li>
<li>The return-from-trap instruction sets the bit back to 1. The library gives the result to the program. In UNIX, a failed call gives <mark class="n" data-why="The sign of a failed call in UNIX. The reason is in errno.">-1</mark> and the reason is in <code>errno</code>.</li>
</ol>
<p>Why a number and not an address? If a program could choose the address, it could jump into the middle of the kernel, just after a permission check.</p>
<h3>Three ways to pass parameters</h3>
<ul>
<li><b>Registers.</b> Simple and fast, but there are few registers.</li>
<li><b>A block in memory.</b> The program puts the parameters in a table and passes <mark class="u" data-why="Only the address goes in the register. The parameters themselves stay in memory.">the address of the block</mark> in a register.</li>
<li><b>The stack.</b> The program pushes the parameters and the OS pops them.</li>
</ul>
<p>The block and the stack do not limit the number of parameters.</p>
<div class="note calc"><b>Worked example: copy a file.</b> The file has 12 KB and the program uses a 4 KB buffer. It needs 2 opens, 3 reads with data, 1 more read that returns 0 (end of file), 3 writes and 2 closes. Total: 2 + 4 + 3 + 2 = <mark class="n" data-why="Do not forget the last read that returns 0. It is a call too.">11</mark> system calls. Each call enters and leaves the kernel, so there are 11 x 2 = 22 mode switches.</div>
<div class="note trap"><b>Trap.</b> A <mark class="t" data-why="Both have the word switch. In a mode switch the process stays the same.">mode switch is not a context switch</mark>. In a mode switch the same process continues, now with kernel code. In a context switch the CPU changes to a different process.</div>` },

    { id: "categories", title: "Six categories of system calls, and how processes talk", html: `
<p>To find the category, ask what the call works on: a process, a file, a device, a fact, another process, or a permission.</p>
<div class="scroll"><table>
<thead><tr><th scope="col">Category</th><th scope="col">Typical jobs</th><th scope="col">UNIX</th><th scope="col">Windows</th></tr></thead>
<tbody>
<tr><td><mark class="s" data-why="Category 1: the call works on a process.">Process control</mark></td><td>Create, load, run, wait, end</td><td><mark class="p" data-why="UNIX calls that work on a process.">fork, execve, exit, wait</mark></td><td>CreateProcess, ExitProcess, WaitForSingleObject</td></tr>
<tr><td><mark class="s" data-why="Category 2: the call works on a file.">File management</mark></td><td>Create, open, read, write, close, delete</td><td><mark class="p" data-why="UNIX calls that work on a file.">open, read, write, close</mark></td><td>CreateFile, ReadFile, WriteFile, CloseHandle</td></tr>
<tr><td><mark class="s" data-why="Category 3: the call works on a device.">Device management</mark></td><td>Request, control and release a device</td><td><mark class="p" data-why="The UNIX call made for devices. read and write also work on devices.">ioctl</mark>, read, write</td><td>SetConsoleMode, ReadConsole, WriteConsole</td></tr>
<tr><td><mark class="s" data-why="Category 4: the call gets or sets a fact.">Information maintenance</mark></td><td>Get or set time, system data, process data</td><td><mark class="p" data-why="Gets a fact, the process ID, and changes nothing.">getpid</mark>, alarm, sleep</td><td>GetCurrentProcessId, SetTimer, Sleep</td></tr>
<tr><td><mark class="s" data-why="Category 5: the call connects processes.">Communications</mark></td><td>Open a channel, send, receive, share memory</td><td><mark class="p" data-why="UNIX calls that connect two processes.">pipe, shm_open, shmat</mark>, mmap</td><td>CreatePipe, CreateFileMapping, MapViewOfFile</td></tr>
<tr><td><mark class="s" data-why="Category 6: the call works on a permission.">Protection</mark></td><td>Get and set permissions and owners</td><td><mark class="p" data-why="UNIX calls that change permissions or owners.">chmod, umask, chown</mark></td><td>SetFileSecurity, and security descriptor calls</td></tr>
</tbody></table></div>
<p><code>read</code> and <code>write</code> are in two rows because UNIX treats devices like files. If the question says only <code>read()</code>, choose file management.</p>
<h3>fork and execve</h3>
<p><mark class="s" data-why="The call that makes a new process."><code>fork()</code></mark> <mark class="p" data-why="What it does.">makes a copy of the calling process</mark>. It is <mark class="u" data-why="No other call here does this. It is a favourite question.">called once and returns twice</mark>: the parent gets the child's PID and the child gets <mark class="n" data-why="How the child knows that it is the child. The parent gets a number above 0.">0</mark>. <mark class="s" data-why="The partner of fork."><code>execve()</code></mark> <mark class="u" data-why="This is the difference from fork. The PID stays the same.">makes no new process</mark>. It <mark class="p" data-why="What it does.">replaces the program inside the current process</mark>, and the PID stays the same. A shell uses both: fork first, then execve in the child, while the parent waits.</p>
<div class="note calc"><b>Worked example.</b> <code>fork(); fork(); printf("x");</code> starts with 1 process. After the first fork there are 2. Both run the second fork, so there are 4. The letter x is printed 2 x 2 = 4 times.</div>
<h3>Two ways to communicate</h3>
<div class="scroll"><table>
<thead><tr><td></td><th scope="col">Shared memory</th><th scope="col">Message passing</th></tr></thead>
<tbody>
<tr><th scope="row">Idea</th><td>Two processes see the same region of memory</td><td>Processes send and receive messages through the kernel</td></tr>
<tr><th scope="row">Kernel work</th><td>Only at the start, to set up the region</td><td>For every message</td></tr>
<tr><th scope="row">Good for</th><td>Much data on one computer (fast)</td><td>Small messages, or different computers</td></tr>
<tr><th scope="row">Hard part</th><td>The processes must <mark class="u" data-why="The price of shared memory: the kernel no longer keeps the order for them.">synchronize</mark> their own access</td><td>Cost of the system calls and of copying</td></tr>
</tbody></table></div>` },

    { id: "build", title: "From source code to a running process", html: `
<p>Follow <code>hello.c</code> from text to process. Each tool takes one kind of file and gives the next kind.</p>
<div class="scroll"><table>
<thead><tr><th scope="col">Step</th><th scope="col">Tool</th><th scope="col">Main job</th><th scope="col">Result</th></tr></thead>
<tbody>
<tr><td>1</td><td><mark class="s" data-why="Tool 1 in the chain.">Preprocessor</mark></td><td>Handles <code>#include</code> and <code>#define</code></td><td>hello.i, still C text</td></tr>
<tr><td>2</td><td><mark class="s" data-why="Tool 2 in the chain.">Compiler</mark></td><td>Checks the C code and translates it to <mark class="p" data-why="What the compiler gives you. It is still text, not machine code.">assembly language</mark></td><td>hello.s</td></tr>
<tr><td>3</td><td><mark class="s" data-why="Tool 3 in the chain.">Assembler</mark></td><td>Translates assembly to machine code</td><td>hello.o, a <mark class="p" data-why="What the assembler gives you. Relocatable means that the final addresses are still open.">relocatable object file</mark></td></tr>
<tr><td>4</td><td><mark class="s" data-why="Tool 4 in the chain.">Linker</mark></td><td>Resolves <mark class="u" data-why="Only the linker does this. Clue in a question: unresolved symbol.">external symbols</mark> and joins object files and libraries</td><td>hello, one executable file on the disk</td></tr>
<tr><td>5</td><td><mark class="s" data-why="Tool 5 in the chain, and part of the OS.">Loader</mark></td><td>Copies the executable from the disk <mark class="u" data-why="Only the loader does this. The linker writes to the disk.">into main memory</mark></td><td>Code and data in the process's address space</td></tr>
</tbody></table></div>
<p>"Relocatable" means that the final addresses are not fixed yet. The linker and loader adjust them later. This adjustment is called <b>relocation</b>.</p>
<h3>What the OS does to start the program</h3>
<ol>
<li>It creates the process and its PCB, with a new process ID.</li>
<li>The loader puts code and static data in the address space. Modern systems load parts only when they are needed.</li>
<li>The OS creates the stack with the program's arguments, and prepares a heap.</li>
<li>In UNIX it gives three open files: 0 input, 1 output, 2 error.</li>
<li>It sets the program counter to the entry point and returns to user mode. The process runs.</li>
</ol>
<p>All of this belongs to the <mark class="s" data-why="The OS service that all these steps belong to.">program execution</mark> service.</p>
<h3>Static and dynamic linking</h3>
<p>With <mark class="s" data-why="One of a pair."><b>static linking</b></mark>, library code is <mark class="p" data-why="Each program has its own copy, so the files are larger.">copied into every executable</mark> at build time. With <mark class="s" data-why="The other one of the pair."><b>dynamic linking</b></mark>, the executable <mark class="p" data-why="The library is found later, when the program is loaded or runs.">keeps only a reference</mark>. The library (<code>.dll</code> in Windows, <code>.so</code> in Linux) is connected when the program is loaded or while it runs, and <mark class="u" data-why="The advantage of dynamic linking. The worked example counts it.">many processes share one copy in memory</mark>.</p>
<div class="note calc"><b>Worked example.</b> Eight processes each have 1 MB of their own code and use the same 3 MB library. Static: 8 x (1 + 3) = 32 MB. Dynamic: 8 x 1 + 3 = <mark class="n" data-why="The library is counted once, not eight times.">11 MB</mark>. Sharing saves 21 MB.</div>
<div class="note trap"><b>Trap.</b> The error "unresolved external symbol" (GCC says "Undefined reference") comes from the <mark class="t" data-why="The error appears while you compile, so people blame the compiler. It accepted the call.">linker, not the compiler</mark>. The compiler accepted the call. The linker could not find the function's body. The error "cannot open shared library" comes later, at load time.</div>` },

    { id: "kernels", title: "Kernel structures", lab: "os-kernels", html: `
<p>Every design answers one question: <b>which OS parts run in kernel mode, and how do they talk to each other?</b></p>
<h3><mark class="s" data-why="Structure 1. Mono means one.">Monolithic</mark></h3>
<p>The scheduler, file system, drivers and memory manager are together in <mark class="u" data-why="The clue for monolithic: everything together, everything privileged.">one large address space in kernel mode</mark>. They call each other like normal functions. This is fast. But one bad pointer in one driver can damage any part of the kernel and stop the machine.</p>
<h3><mark class="s" data-why="Structure 2.">Layered</mark></h3>
<p>The OS is <mark class="p" data-why="What layered means.">a stack of levels</mark>. Layer 0 is the hardware and the top layer is the user interface. A layer hides its details from the layers above it. This makes the system easier to test: check layer 1, then layer 2 on top of it, and so on. The main cost is <mark class="u" data-why="The clue for the weak side of layers: every layer adds a step.">overhead</mark>, because a request passes through many layers. It is also hard to choose the order of the layers.</p>
<div class="note must"><b>One word to know.</b> The problem set describes strict layers: layer N calls only <mark class="u" data-why="Strict layers talk only to the layer directly below.">layer N-1</mark>. The Silberschatz textbook lets layer N use <b>any lower layer</b>. For the exam, both sentences mean "layered".</div>
<h3><mark class="s" data-why="Structure 3. Micro means very small.">Microkernel</mark></h3>
<p>The kernel <mark class="p" data-why="What a microkernel does.">keeps only the minimum</mark>: basic scheduling, basic memory management and <mark class="u" data-why="One of the three things that must stay in a microkernel, because the other parts need it to talk.">inter-process communication (IPC)</mark>. File systems and drivers are user-mode processes that talk by message passing. A failed driver can be restarted, and new services do not change the kernel. The price is more messages and more mode switches.</p>
<h3><mark class="s" data-why="Structure 4.">Loadable modules</mark></h3>
<p>A core kernel is always in memory. Other parts, such as drivers, are <mark class="p" data-why="What modules do. Note the words kernel space.">added to kernel space when they are needed</mark>. Linux is monolithic and modular at the same time. A module still runs in kernel mode, so a bad module can still crash the system.</p>
<h3><mark class="s" data-why="Structure 5.">Hybrid</mark></h3>
<p>Hybrid kernels <mark class="p" data-why="What a hybrid does. Windows and macOS are the examples.">mix the ideas</mark>. Speed-critical services stay in kernel mode, as in a monolithic kernel. Some other services run in user mode, as in a microkernel. The aim is <mark class="u" data-why="The clue for hybrid: it wants the strong points of both sides.">speed plus modularity and stability</mark>. macOS combines the Mach microkernel with BSD code. Windows NT keeps most services in kernel mode and runs some subsystems in user mode.</p>
<div class="scroll"><table>
<thead><tr><th scope="col">Structure</th><th scope="col">In kernel mode</th><th scope="col">How parts talk</th><th scope="col">Strong point</th><th scope="col">Weak point</th><th scope="col">Examples</th></tr></thead>
<tbody>
<tr><td>Monolithic</td><td>All OS services</td><td>Function calls</td><td>Fast</td><td>One fault can stop all</td><td>Traditional UNIX, Linux, BSD</td></tr>
<tr><td>Layered</td><td>Usually all OS layers</td><td>Calls to lower layers</td><td>Easy to test and debug</td><td>Slow path, hard to order layers</td><td>THE system (6 layers)</td></tr>
<tr><td>Microkernel</td><td>Scheduling, basic memory, IPC</td><td>Messages</td><td>Reliable, easy to extend</td><td>Message overhead</td><td>MINIX 3, QNX, Mach, L4</td></tr>
<tr><td>Modules</td><td>Core plus loaded modules</td><td>Direct calls through interfaces</td><td>Flexible and fast</td><td>A bad module can crash the kernel</td><td>Linux, Solaris</td></tr>
<tr><td>Hybrid</td><td>Most services</td><td>Calls, and some messages</td><td>Balance of speed and structure</td><td>Large and complex kernel</td><td>Windows NT family, macOS (XNU)</td></tr>
</tbody></table></div>
<div class="note calc"><b>Worked example: one file read.</b> In a simple model, a monolithic kernel needs 2 mode switches: in and out. In a microkernel the request goes app to file server to driver, and the reply comes back the same way. That is 4 messages. Each message enters and leaves the kernel, so 4 x 2 = <mark class="n" data-why="4 messages, and each one enters and leaves the kernel.">8</mark> mode switches. Test this in the lab below.</div>` },

    { id: "twists", title: "How the exam twists it", html: `
<p>Most wrong answers in this topic are true sentences about a different term. Learn the pairs.</p>
<div class="scroll"><table>
<thead><tr><th scope="col">Pair</th><th scope="col">How to separate them</th></tr></thead>
<tbody>
<tr><td>Library or system call</td><td>"Request a service from the OS" means <mark class="s" data-why="The answer when a program asks the kernel for something.">system call</mark>. A library is code that runs in user mode.</td></tr>
<tr><td>Accounting or resource allocation</td><td>"Tracks who used what" is accounting. "Decides who gets what" is allocation.</td></tr>
<tr><td>Program execution or protection</td><td>Loading a program and creating its PCB is <mark class="s" data-why="The answer when a program is loaded and gets its PCB.">program execution</mark>.</td></tr>
<tr><td>Compiler or linker</td><td>Translate source: compiler. Resolve symbols and merge object files: <mark class="s" data-why="The answer when object files are joined.">linker</mark>.</td></tr>
<tr><td>Linker or loader</td><td>The linker writes a file on the disk. The loader fills <mark class="u" data-why="Where the loader works. The linker works on the disk.">main memory</mark>.</td></tr>
<tr><td>Monolithic or microkernel</td><td>"All in one address space in kernel mode" is monolithic. "Tiny kernel, file system in ring 3" is a microkernel.</td></tr>
<tr><td>Modules or microkernel</td><td>Both add parts later. A module runs in <mark class="t" data-why="A module is added later, like a microkernel server. But it has full power, so a bug can crash everything.">kernel mode</mark>. A microkernel server runs in user mode.</td></tr>
<tr><td>Hybrid or "half and half"</td><td>A hybrid kernel is not 50% user mode. Most services stay in kernel mode for speed.</td></tr>
</tbody></table></div>
<h3>Words that make a choice wrong</h3>
<p>Be careful with choices that say "eliminates", "always", "guarantees" or "total inability". No kernel structure removes system calls or kernel mode. No structure makes bugs impossible.</p>
<div class="note must"><b>Page tables or mode bit?</b> Page tables protect memory. But something must stop a user program from changing the page tables. That is the <mark class="u" data-why="The protection under all other protection.">mode bit</mark>, because the instruction that changes them is privileged. When a question lists "halt the CPU" together with "modify page tables", the answer is dual-mode operation.</div>
<div class="note"><b>Self-test.</b> Say the full chain without looking: library call, number in a register, trap, mode bit 0, table lookup, checks, work, return-from-trap, mode bit <mark class="n" data-why="Back to user mode. The chain starts at 1, goes to 0 and ends at 1.">1</mark>.</div>` }
  ],

  cheat: [
    `<mark class="s" data-why="Full power.">Kernel mode</mark>: mode bit <mark class="n" data-why="Choices swap 0 and 1.">0</mark>, all instructions. <mark class="s" data-why="Limited power.">User mode</mark>: mode bit <mark class="n" data-why="1 is for the ordinary user.">1</mark>, <mark class="u" data-why="The hardware refuses them.">no privileged instructions</mark>.`,
    `<mark class="s" data-why="Kernel only.">Privileged</mark>: halt, page tables, interrupts off, set timer, device I/O. <mark class="s" data-why="Any program.">Not privileged</mark>: <mark class="t" data-why="It looks powerful, but user code must be able to use it.">the trap instruction</mark> itself.`,
    `<mark class="s" data-why="The most asked term.">System call</mark> = <mark class="p" data-why="The definition to choose.">the program's interface to the kernel</mark>. <mark class="s" data-why="Often confused with it.">Library code</mark> runs in <mark class="u" data-why="This is the difference.">user mode</mark> and may use system calls.`,
    `<mark class="s" data-why="The full chain of one call.">Path</mark>: library, number + parameters, trap (<mark class="n" data-why="Into the kernel.">bit 0</mark>), table lookup, checks, work, return-from-trap (<mark class="n" data-why="Back to the user.">bit 1</mark>).`,
    `<mark class="s" data-why="Three ways to pass them.">Parameters</mark> go in <mark class="p" data-why="Fast, but few.">registers</mark>, in <mark class="p" data-why="Only its address goes in a register.">a memory block</mark> (its address in a register), or on <mark class="p" data-why="Pushed by the program.">the stack</mark>.`,
    `<mark class="s" data-why="They help a person or a program.">User services</mark>: UI, program execution, I/O, files, communication, error detection. <mark class="s" data-why="They keep the whole machine efficient and safe.">System services</mark>: allocation, accounting, protection and security.`,
    `<mark class="s" data-why="Looks back.">Accounting</mark> <mark class="u" data-why="The clue word.">records</mark> who used how much. <mark class="s" data-why="Looks forward.">Allocation</mark> <mark class="u" data-why="The clue word.">decides</mark> who gets it.`,
    `<mark class="s" data-why="Works on a process.">Process control</mark>: <mark class="p" data-why="fork copies, execve replaces.">fork, execve</mark>, exit, wait. <mark class="s" data-why="Gets a fact.">Information</mark>: getpid. <mark class="s" data-why="Connects processes.">Communication</mark>: pipe, shmat. <mark class="s" data-why="Works on permissions.">Protection</mark>: chmod, chown.`,
    `IPC: <mark class="s" data-why="Way 1.">shared memory</mark> is <mark class="p" data-why="The kernel only helps at the start.">fast</mark> but <mark class="u" data-why="The processes must keep the order themselves.">needs synchronization</mark>. <mark class="s" data-why="Way 2.">Message passing</mark> uses <mark class="u" data-why="Slower, but it also works between computers.">the kernel for every message</mark>.`,
    `<mark class="s" data-why="Tool 1.">Compiler</mark> gives assembly, <mark class="s" data-why="Tool 2.">assembler</mark> gives .o, <mark class="s" data-why="Tool 3.">linker</mark> <mark class="u" data-why="Only the linker does this.">resolves symbols</mark> and gives the executable, <mark class="s" data-why="Tool 4.">loader</mark> <mark class="u" data-why="Only the loader does this.">puts it in memory</mark>.`,
    `<mark class="s" data-why="Mono means one.">Monolithic</mark>: <mark class="u" data-why="The clue.">all in one kernel address space</mark>, fast. <mark class="s" data-why="A stack of levels.">Layered</mark>: <mark class="u" data-why="Its weak side.">overhead</mark> from many layers. <mark class="s" data-why="Micro means very small.">Microkernel</mark>: <mark class="u" data-why="The clue.">tiny kernel, services in user mode</mark>, messages.`,
    `<mark class="s" data-why="Mixes two designs.">Hybrid</mark> (Windows, macOS): <mark class="u" data-why="It takes the strong point of each.">monolithic speed plus microkernel modularity and stability</mark>.`
  ],

  cards: [
    ["What are the two main roles of an operating system?", "It manages and shares the hardware resources, and it gives services to programs and users."],
    ["What is the kernel?", "The core of the OS. It stays in memory the whole time and runs in kernel mode with full control of the hardware."],
    ["What does a process control block (PCB) store?", "The data that the OS keeps for one process: ID, state, saved registers, memory information and open files."],
    ["Which mode bit value means user mode, and which means kernel mode?", "<b>1</b> is user mode. <b>0</b> is kernel mode."],
    ["What is a privileged instruction?", "An instruction that the CPU executes only in kernel mode, such as halt or changing the page table register."],
    ["What happens when user code tries a privileged instruction?", "The hardware does not execute it. It raises an exception, the kernel gets control, and the OS normally ends the program."],
    ["Name the three kinds of events that move the CPU from user mode to kernel mode.", "A trap (system call), an exception (program error), and an interrupt (device or timer)."],
    ["Why does the OS need a timer interrupt?", "To get the CPU back from a program that never makes a system call, for example one in an endless loop."],
    ["What is a system call?", "The interface that lets a user program request a service from the kernel. It enters the kernel with a trap."],
    ["How does <code>strlen()</code> differ from <code>write()</code>?", "<code>strlen()</code> does all its work in user mode. <code>write()</code> must enter the kernel."],
    ["How does the kernel find the right code for a system call?", "It uses the system call number as an index into the system call table."],
    ["Name three ways to pass parameters to a system call.", "In registers, in a memory block whose address is in a register, or on the stack."],
    ["Name the six OS services that help users and programs.", "User interface, program execution, I/O operations, file management, communication, error detection."],
    ["Name the three OS services that keep the system efficient and safe.", "Resource allocation, accounting (logging), and protection and security."],
    ["Which service loads a compiled program and creates its PCB?", "Program execution."],
    ["Which category do <code>fork()</code> and <code>execve()</code> belong to?", "Process control. fork creates a process. execve replaces the program inside a process."],
    ["Which category do <code>pipe()</code> and <code>shmat()</code> belong to?", "Communications. A pipe moves bytes between processes, and shmat attaches shared memory."],
    ["What does <code>fork()</code> return?", "The child's PID in the parent and 0 in the child. If it fails, the parent gets -1."],
    ["What are the two basic models of inter-process communication?", "Shared memory and message passing."],
    ["What is the main job of a linker?", "It resolves external symbols and joins object files and libraries into one executable file."],
    ["What is the main job of a loader?", "It brings the executable from secondary storage into main memory so that it can run."],
    ["Static or dynamic linking: which one shares one library copy between processes?", "Dynamic linking. Static linking copies the library code into every executable."],
    ["What defines a monolithic kernel?", "All core services run together in one address space in kernel mode and call each other directly."],
    ["What is the main disadvantage of a layered OS?", "Overhead: each request passes through several layers. Choosing the order of the layers is also hard."],
    ["What stays inside a microkernel?", "Only basic scheduling, basic memory management and IPC. Drivers and file systems run in user mode."],
    ["Why can a driver crash be less serious in a microkernel?", "The driver is a separate user-mode process, so its fault cannot damage kernel memory. The system can restart it."],
    ["How does a loadable kernel module differ from a microkernel server?", "The module runs in kernel space in kernel mode. The server is a process in user mode."],
    ["Why do Windows and macOS use a hybrid kernel?", "To join the speed of a monolithic kernel with the modularity and stability ideas of a microkernel."]
  ],

  quiz: [
    { q: "A program calls <code>strlen()</code>, then <code>getpid()</code>, then <code>strlen()</code> again. Assume that <code>getpid()</code> enters the kernel. What is the mode bit while the main work of each of the three calls is done?",
      c: ["0, 1, 0", "1, 0, 1", "1, 1, 1", "0, 0, 0"], a: 1,
      why: "strlen only counts characters in the program's own memory, so it stays in user mode (1). The body of getpid runs in the kernel (0). After return-from-trap the bit is 1 again.",
      not: ["This has the two values reversed: 1 is user mode and 0 is kernel mode.", "", "This would mean that getpid is done without the kernel, but the question says it enters the kernel.", "Library code such as strlen never runs in kernel mode."] },
    { q: "Which of these instructions must stay available in user mode?",
      c: ["Set the timer", "Turn interrupts off", "Load the page table register", "Execute a trap"], a: 3,
      why: "The trap instruction is how user code asks for a service. If it were privileged, no program could make a system call.",
      not: ["A program could give itself endless CPU time, so this is privileged.", "The OS could never take the CPU back, so this is privileged.", "A program could reach the memory of others, so this is privileged.", ""] },
    { q: "A program copies a 20 KB file with a 4 KB buffer. It opens both files, reads until <code>read()</code> returns 0, writes each full buffer, and closes both files. How many system calls does it make?",
      c: ["10", "14", "15", "30"], a: 2,
      why: "2 opens + 5 reads with data + 1 read that returns 0 + 5 writes + 2 closes = 15.",
      not: ["This counts only the 5 reads and 5 writes with data.", "This forgets the last read, which returns 0 at the end of the file.", "", "This is the number of mode switches (15 x 2), not the number of calls."] },
    { q: "A loop calls <code>printf()</code> 1,000 times and prints 8 characters each time to a file. The library sends its buffer to the kernel each time it holds 4,000 characters. How many <code>write()</code> system calls are made?",
      c: ["2", "8", "1,000", "8,000"], a: 0,
      why: "The total is 1,000 x 8 = 8,000 characters, and 8,000 / 4,000 = 2. The buffer in user memory saves many trips to the kernel.",
      not: ["", "8 is the number of characters in one printf, not the number of buffers.", "This assumes one system call for every printf, so it ignores the buffer.", "This assumes one system call for every character."] },
    { q: "A process runs these lines and no call fails. How many times is the letter printed?", code: "fork();\nfork();\nprintf(\"x\\n\");",
      c: ["2", "3", "4", "8"], a: 2,
      why: "The first fork makes 2 processes. Both execute the second fork, so there are 4 processes, and each one prints once.",
      not: ["This counts only one of the two forks.", "This adds one process per fork, but the child also executes the second fork.", "", "Eight processes need three forks."] },
    { q: "Process 50 calls <code>execve()</code> successfully. What is true now?",
      c: ["Process 51 runs the new program, and process 50 waits", "Process 50 runs the new program", "The old program gets 0 as the return value", "The old program continues after the new program ends"], a: 1,
      why: "execve replaces the program inside the calling process. No process is created, so the PID stays 50.",
      not: ["Creating a new process is the job of fork, not of execve.", "", "A successful execve does not return, because the old program is gone.", "The code of the old program has been replaced, so there is nothing to continue."] },
    { q: "A system call needs 9 parameters, but only 6 registers are available for them. What is the usual solution?",
      c: ["Put them in a memory block and pass its address in a register", "Execute one extra trap for each parameter that does not fit", "Let the program switch to kernel mode and write them there", "Let the kernel read the values from the executable file on the disk"], a: 0,
      why: "One register is enough to hold the address of a block, and the block can hold any number of parameters.",
      not: ["", "Each trap is a complete, separate request. It cannot carry the missing part of another call.", "User code can never put itself in kernel mode.", "Parameters are computed while the program runs, so they are not in the executable file."] },
    { q: "Ten running programs each have 2 MB of their own code and use the same 5 MB library. How much memory is saved if the library is linked dynamically and shared, and not linked statically?",
      c: ["25 MB", "45 MB", "50 MB", "70 MB"], a: 1,
      why: "Static: 10 x (2 + 5) = 70 MB. Shared: 10 x 2 + 5 = 25 MB. The saving is 70 - 25 = 45 MB.",
      not: ["25 MB is the memory that is still used, not the saving.", "", "This removes all ten copies, but one copy of the library must stay in memory.", "70 MB is the total with static linking."] },
    { q: "Two C files compile without errors. Then the build stops with: unresolved external symbol <code>area</code>. Which tool gives this message?",
      c: ["Preprocessor", "Compiler", "Linker", "Loader"], a: 2,
      why: "The call to area is an external symbol. The linker must find its definition in some object file or library, and it did not.",
      not: ["The preprocessor only handles lines such as #include and #define.", "The compiler already finished. It leaves the address of area open for a later tool.", "", "The loader starts only after an executable exists, and here none was made."] },
    { q: "A program was built without errors. When the user starts it, this message appears: cannot open shared library libm.so. Which part reports the problem?",
      c: ["The assembler", "The compiler", "The static linker", "The dynamic linker at load time"], a: 3,
      why: "A dynamically linked program needs its shared libraries when it starts. The dynamic linker looks for them at that moment.",
      not: ["The assembler only turned assembly into object code during the build.", "The compiler worked during the build, and the build had no errors.", "The static linker only stored a reference to the library in the executable, and it finished earlier.", ""] },
    { q: "In a microkernel an app asks the file server, the file server asks the disk driver, and the driver asks a bus server. Each request and each reply is one message. Each message costs 2 mode switches. How many mode switches are needed?",
      c: ["3", "6", "12", "24"], a: 2,
      why: "There are 3 requests and 3 replies, so 6 messages. 6 x 2 = 12 mode switches.",
      not: ["This is only the number of requests.", "This is the number of messages. Each one goes into the kernel and out again.", "", "This counts the replies twice."] },
    { q: "In a strict layered OS, layer 0 is the hardware and layer 5 is the user program. Each step between two neighbour layers costs 2 microseconds. How long does a request take to go down to the hardware and come back?",
      c: ["10 microseconds", "20 microseconds", "24 microseconds", "40 microseconds"], a: 1,
      why: "From layer 5 to layer 0 there are 5 steps, and 5 more to come back. 10 x 2 = 20 microseconds.",
      not: ["This is the time for one direction only.", "", "This counts 6 layers in each direction, but 6 layers have only 5 steps between them.", "This multiplies by 2 one time too many."] },
    { q: "A user program enters an endless loop and makes no system calls. What gives the CPU back to the OS?",
      c: ["The next library call of the program", "The mode bit, which resets after a fixed number of instructions", "The loader, which checks the program again", "A timer interrupt"], a: 3,
      why: "The kernel sets the timer before it starts the program. When the time is over, the hardware interrupts the loop and jumps to a kernel handler.",
      not: ["The loop never reaches another call, so the OS would wait forever.", "The mode bit changes only with a trap, exception, interrupt or return. It does not count instructions.", "The loader works when a program starts, not while it loops.", ""] },
    { q: "Which pair contains only services that keep the system itself efficient and safe?",
      c: ["Resource allocation and accounting", "Program execution and error detection", "User interface and file management", "I/O operations and communication"], a: 0,
      why: "The system group has three services: resource allocation, accounting, and protection and security. The other six help users and programs.",
      not: ["", "Both of these are in the group that helps users and programs.", "Both of these are direct help for the user.", "Both of these do work that a program asks for."] },
    { q: "Two processes on one computer exchange 500 MB images many times per second. Which method is faster, and what must the programmer add?",
      c: ["Shared memory, with their own synchronization", "Shared memory, and nothing else, because the kernel orders every access", "Message passing, with a direct link that avoids the kernel", "Message passing, and nothing else, because messages are never copied"], a: 0,
      why: "After the region is set up, reads and writes are normal memory accesses without the kernel. For the same reason, the processes must coordinate their access themselves.",
      not: ["", "The kernel only sets up the region. It does not see each read and write.", "Messages go through the kernel. That is the reason for their extra cost.", "Normal message passing copies the data, and this is expensive for 500 MB."] },
    { q: "An audio driver runs as a separate user-mode process. A bug makes it write to an illegal address. What is the most likely result?",
      c: ["The kernel's data is damaged and the machine stops", "Only the driver process ends, and the system can restart it", "The driver changes to kernel mode and repeats the write", "All processes lose their open files"], a: 1,
      why: "The hardware catches the illegal access, because a user-mode process can use only its own memory. The kernel ends that process and the other parts continue.",
      not: ["This would happen with a driver inside a monolithic kernel. Here the driver has no access to kernel memory.", "", "A process cannot raise its own privilege. The fault gives control to the kernel.", "Open files belong to each process, and the other processes are not affected."] },
    { q: "Which statement about the macOS kernel (XNU) is correct?",
      c: ["All its file systems run as user-mode servers, as in a pure microkernel", "It has no kernel mode, because messages replaced it", "It is one fixed program, so code can never be added while it runs", "It joins Mach and BSD code in one kernel"], a: 3,
      why: "XNU is a hybrid: Mach gives scheduling, memory and messaging, and BSD gives file systems, networking and the UNIX interface.",
      not: ["The BSD part of the kernel contains file systems, so it is not a pure microkernel.", "Every protected OS needs kernel mode, and messages are delivered by code in kernel mode.", "macOS has supported kernel extensions, which add code to the running kernel.", ""] },
    { q: "Linux loads a driver as a kernel module. Why can a bug in this module still stop the whole system?",
      c: ["It runs in kernel mode and shares the kernel's memory", "It sends messages, and lost messages block the scheduler", "It runs in user mode, but with the highest priority", "It must be linked again after each system call"], a: 0,
      why: "Loading a module at run time changes when the code is added, not its privilege. The module can write to any kernel memory.",
      not: ["", "Modules use direct function calls. Message passing between services is the microkernel style.", "Modules are in kernel space. If they were in user mode, the damage would be limited.", "A module is linked into the kernel once, when it is loaded."] },
    { q: "The same C source file with <code>open()</code> and <code>read()</code> compiles on Linux and on macOS, although their system call numbers are different. Why?",
      c: ["The compiler removes all system calls from the program", "Both offer the POSIX API, and each library makes the right trap", "The hardware translates the numbers of one OS to the other", "The kernel reads the source code and selects the number at run time"], a: 1,
      why: "The programmer writes to the API. The library on each system hides the local call numbers and the local trap instruction.",
      not: ["The program still needs the kernel to open and read a file.", "", "The CPU does not know the meaning of the numbers. Only the kernel's table gives them a meaning.", "The kernel never sees source code. It receives only a number and parameters."] },
    { q: "Which pair of calls belongs to the communications category?",
      c: ["<code>chmod()</code> and <code>chown()</code>", "<code>getpid()</code> and <code>uname()</code>", "<code>ioctl()</code> and <code>open()</code>", "<code>pipe()</code> and <code>shm_open()</code>"], a: 3,
      why: "A pipe carries bytes from one process to another, and shm_open opens memory that processes can share.",
      not: ["These change permissions and owners, so they are protection calls.", "These ask for facts, so they are information maintenance calls.", "ioctl controls a device and open works on a file.", ""] },
    { q: "Put these events in the right order: (1) object files and libraries are joined, (2) C becomes assembly, (3) the program counter is set to the entry point, (4) the executable is copied to memory, (5) mnemonics become machine code.",
      c: ["2, 5, 1, 4, 3", "5, 2, 1, 4, 3", "2, 1, 5, 4, 3", "2, 5, 4, 1, 3"], a: 0,
      why: "Compiler (2), assembler (5), linker (1), loader (4), and then the process starts (3).",
      not: ["", "The assembler needs the assembly file that the compiler produces, so 2 must be before 5.", "The linker joins object files, and they exist only after the assembler has worked.", "The loader needs the finished executable, so linking must be before loading."] },
    { q: "Program A reads 8,192 bytes with one <code>read()</code> per byte. Program B reads the same bytes with 4,096 bytes per <code>read()</code>. How many times more system calls does A make?",
      c: ["Equal, because the data is the same", "2 times", "4,096 times", "8,192 times"], a: 2,
      why: "A makes 8,192 calls. B makes 8,192 / 4,096 = 2 calls. 8,192 / 2 = 4,096 times more trips to the kernel.",
      not: ["The data is the same, but every call has its own cost to enter and leave the kernel.", "2 is the number of calls that B makes.", "", "8,192 is the number of calls that A makes, not the ratio."] },
    { q: "How does the hardware know where the kernel's system call handler starts?",
      c: ["The program gives the address together with the trap", "The compiler writes the address in each executable", "The linker finds it when it resolves symbols", "The kernel sets it at boot, in kernel mode"], a: 3,
      why: "The machine boots in kernel mode, and the kernel tells the hardware the handler addresses. Only privileged code can change them later.",
      not: ["Then a program could jump to any place in the kernel, for example after a permission check.", "User programs hold only call numbers. They do not hold kernel addresses.", "The linker connects user code and libraries, not the program and the kernel.", ""] },
    { q: "A program calls <code>open()</code> for a file that its user may not read. What normally happens?",
      c: ["The hardware ends the process, as with a privileged instruction", "The call returns 0 and the file looks empty", "The call returns -1 and <code>errno</code> tells the reason", "The library repeats the trap until the kernel accepts it"], a: 2,
      why: "The request itself is legal. The kernel checks the permissions, refuses, and reports an error. The program continues and can react.",
      not: ["The trap was legal, so the hardware has no reason to raise an exception.", "0 is a valid file descriptor (standard input), so it cannot signal an error.", "", "The library does not repeat the call. It gives the error to the program."] }
  ],

  ps: [
    { n: "II-10", q: "What stops an ordinary application from halting the processor, changing the page tables or using hardware registers directly?",
      c: ["Dual-mode operation: user mode and kernel mode, separated by a mode bit in the hardware", "Cooperative multitasking, where each program gives up the CPU by choice", "Page tables with read-only permissions, and nothing else", "A check of the program's instructions by the compiler or at load time"], a: 0,
      why: "The CPU tests the mode bit before every privileged instruction. In user mode the instruction is refused and the OS gets control.",
      not: ["", "This depends on good behaviour. A bad program could ignore it.", "Read-only pages protect some memory, but they do not stop instructions such as halt.", "Checks before the run cannot stop code that is created or changed while the program runs. The hardware must check."],
      trap: "Page tables also protect memory, but the mode bit is what protects the page tables." },
    { n: "II-11", q: "A user program wants a service from the operating system. Which interface does it use?",
      c: ["A library", "System calls", "Assembly instructions", "The compiler"], a: 1,
      why: "A system call is the defined entry into the kernel. Only the kernel can carry out the service.",
      not: ["A library can wrap a system call, but its own code runs in user mode and is not the entry to the OS.", "", "Ordinary instructions run on the CPU without the OS. Only the trap instruction inside a system call reaches the kernel.", "The compiler translates source code before the program runs."],
      trap: "Programs often reach the OS through a library function, but the interface to the OS itself is the system call." },
    { n: "II-12", q: "Which OS service lets users and programs make, change, read, write and remove files and directories?",
      c: ["File management", "Accounting", "Resource allocation", "Error detection"], a: 0,
      why: "All the listed actions work on files and directories. Textbooks also call this service file-system manipulation.",
      not: ["", "Accounting records how much of each resource was used.", "Resource allocation decides which program gets the CPU, memory or a device.", "Error detection notices faults and reacts to them."] },
    { n: "II-13", q: "Which OS service keeps a record of how much of each computer resource every user consumes?",
      c: ["Protection", "Accounting", "I/O operations", "Communication"], a: 1,
      why: "Accounting collects usage data for bills or statistics. Newer books call it logging.",
      not: ["Protection controls access. It does not measure use.", "", "I/O operations move data between programs and devices.", "Communication moves data between processes."],
      trap: "Do not mix it with resource allocation, which gives out resources. Accounting only records their use." },
    { n: "II-14", q: "Processes need to exchange information through the OS communication service. What are the main ways?",
      c: ["Shared memory and message passing", "Paging and segmentation", "Interrupt masking", "Spooling and caching"], a: 0,
      why: "Processes either use a common memory region, or they send messages that the kernel delivers.",
      not: ["", "These are ways to manage memory, not to exchange data.", "This delays interrupts for a short time. It carries no data between processes.", "Spooling queues jobs for a device and caching keeps fast copies of data."] },
    { n: "II-15", q: "The OS brings a compiled program from the disk into main memory and sets up its process control block. Which service is doing the main work?",
      c: ["Accounting", "Protection and security", "Program execution", "Error detection"], a: 2,
      why: "Program execution means to load a program, run it and end it. A new process needs a PCB before it can run.",
      not: ["Accounting would only record the resources that the program uses.", "Protection checks access rights. It does not load the program.", "", "Error detection acts when something goes wrong, not at a normal start."],
      trap: "The loader is the tool that copies the program. The question asks for the service, so the answer is program execution." },
    { n: "II-16", q: "Which pair of UNIX-like system calls is in the process control category?",
      c: ["<code>open()</code> and <code>close()</code>", "<code>stat()</code> and <code>getpid()</code>", "<code>fork()</code> and <code>execve()</code>", "<code>pipe()</code> and <code>shmat()</code>"], a: 2,
      why: "fork creates a process, and execve loads a new program into a process.",
      not: ["They open and close a file. They do not create or change a process.", "They only ask for facts: stat about a file, getpid about the current process.", "", "pipe makes a channel between processes, and shmat attaches a shared memory segment."],
      trap: "getpid has \"process\" in its meaning, but it controls nothing. It only returns a number." },
    { n: "II-17", q: "What is the main job of the linker when a program is built?",
      c: ["It turns readable source code into the assembly language of one platform", "It resolves external symbols and joins object files and libraries into one executable image", "It connects virtual addresses to physical memory pages when the process starts", "It removes debugging symbols from the source code before the code is parsed"], a: 1,
      why: "Each object file may use functions that are defined in another file. The linker finds these definitions and builds one executable.",
      not: ["The compiler does this earlier. The linker starts when the object files are ready.", "", "This is done by the OS memory manager together with the hardware, at run time.", "Source code has no debugging symbols yet, and the linker never works on source text."] },
    { n: "II-18", q: "Which description fits a monolithic kernel?",
      c: ["Every OS service is an isolated user-mode daemon that talks through IPC", "The kernel has only a very small scheduler and IPC, and file systems run in ring 3", "The scheduler, file systems, device drivers and memory manager run together in one large address space in kernel mode", "The OS is split into strict rings, where layer N can call only layer N-1"], a: 2,
      why: "Monolithic means one piece. All core services share one privileged address space and call each other directly.",
      not: ["This describes services outside the kernel, which is the microkernel idea.", "Ring 3 is user mode. In a monolithic kernel the file system runs in kernel mode.", "", "Here each layer may use only the layer below it. In a monolithic kernel every part can call every other part."],
      trap: "Choice d is the layered design in its strict form. The Silberschatz textbook allows layer N to use any lower layer, but the answer to this item does not change." },
    { n: "II-19", q: "What is a main weakness of an operating system with strict layers?",
      c: ["Lower performance, because requests and control pass through several layers in between", "No way at all to have memory protection between the layers", "No support for threads or concurrent work", "One bug in any layer is certain to destroy the CPU hardware"], a: 0,
      why: "Each layer adds a call and some work. A request to the hardware pays this price at every level, on the way down and on the way back.",
      not: ["", "Layers can be protected from each other. The Multics system did this with hardware rings.", "Threads and concurrency do not depend on layers. The layered THE system ran several processes at the same time.", "A software bug can stop the system, but it does not destroy the CPU."],
      trap: "Extreme words such as \"total inability\" and \"guarantees\" are a sign of a wrong choice. In the PDF the letter of choice c is missing, but the text is there." },
    { n: "II-20", q: "Why do commercial systems such as Windows and macOS have a hybrid kernel, and not a pure microkernel or a pure monolithic kernel?",
      c: ["To remove system calls and kernel mode completely", "Because a hybrid kernel needs no privilege levels in the CPU", "To keep the kernel code below 50 kilobytes in every version", "To join the speed of a monolithic kernel with the modularity and stability of a microkernel"], a: 3,
      why: "Busy services stay in kernel mode, so they are fast. Other services are separated, so the system is easier to extend and some faults stay local.",
      not: ["A hybrid kernel still uses kernel mode, and programs still make system calls.", "It needs the user and kernel modes of the CPU like every other protected OS.", "Hybrid kernels are large. A very small size is a goal of microkernels.", ""],
      trap: "In real hybrid kernels most services still run in kernel mode. Some experts say that \"hybrid\" is only a new name for a well-structured monolithic kernel." }
  ],

  refs: [
    ["Operating System Concepts, chapter 2 slides (Silberschatz, Galvin, Gagne; revised by S. Weiss, Hunter College)", "https://www.cs.hunter.cuny.edu/~sweiss/course_materials/csci340/slides/chapter02.pdf"],
    ["Operating System Concepts, chapter 1 slides: dual-mode operation and timer (Hunter College)", "https://www.cs.hunter.cuny.edu/~sweiss/course_materials/csci340/slides/chapter01.pdf"],
    ["OSTEP, Mechanism: Limited Direct Execution (Arpaci-Dusseau, University of Wisconsin-Madison)", "https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-mechanisms.pdf"],
    ["OSTEP, The Abstraction: The Process (Arpaci-Dusseau, University of Wisconsin-Madison)", "https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-intro.pdf"],
    ["COS 318, OS Structures and System Calls (J. P. Singh, Princeton University)", "https://www.cs.princeton.edu/courses/archive/fall14/cos318/lectures/3.OSStructure.pdf"],
    ["Modular system programming in MINIX 3 (Herder and others, USENIX ;login:, 2006)", "https://files.usenix.org/s3fs-public/cdn/herder_1.pdf"],
    ["Linux system call table for x86-64 (Linux kernel source)", "https://raw.githubusercontent.com/torvalds/linux/master/arch/x86/entry/syscalls/syscall_64.tbl"],
    ["syscall(2), Linux manual page", "https://man7.org/linux/man-pages/man2/syscall.2.html"],
    ["fork(2), Linux manual page", "https://man7.org/linux/man-pages/man2/fork.2.html"],
    ["execve(2), Linux manual page", "https://man7.org/linux/man-pages/man2/execve.2.html"],
    ["open(2), Linux manual page", "https://man7.org/linux/man-pages/man2/open.2.html"],
    ["ld.so(8), the dynamic linker, Linux manual page", "https://man7.org/linux/man-pages/man8/ld.so.8.html"],
    ["shm_overview(7), POSIX shared memory, Linux manual page", "https://man7.org/linux/man-pages/man7/shm_overview.7.html"],
    ["setbuf(3), stream buffering, Linux manual page", "https://man7.org/linux/man-pages/man3/setbuf.3.html"],
    ["User mode and kernel mode (Microsoft Learn)", "https://learn.microsoft.com/en-us/windows-hardware/drivers/gettingstarted/user-mode-and-kernel-mode"],
    ["Kernel architecture overview (Apple Developer archive)", "https://developer.apple.com/library/archive/documentation/Darwin/Conceptual/KernelProgramming/Architecture/Architecture.html"],
    ["QNX OS system architecture (QNX)", "https://www.qnx.com/developers/docs/8.0/com.qnx.doc.neutrino.sys_arch/topic/intro.html"],
    ["Hybrid kernel (Wikipedia)", "https://en.wikipedia.org/wiki/Hybrid_kernel"]
  ]
});

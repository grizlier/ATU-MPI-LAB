const tasks=await fetch('tasks.json').then(r=>r.json());
const sections=[...new Set(tasks.map(t=>t.section))];
let activeSection='Все разделы',current=1;
let completed=JSON.parse(localStorage.getItem('mpiDone')||'[]');
const $=s=>document.querySelector(s), task=t=>tasks.find(x=>x.id===t);

function save() {
	localStorage.setItem('mpiDone',JSON.stringify(completed));
	$('#progressText').textContent=`${completed.length} / 100 выполнено`;
	renderList()
}

function renderFilters() { 
	$('#filters').innerHTML=['Все разделы',...sections].map(s=>`<button class="${activeSection===s?'active':''}" data-section="${esc(s)}">${s==='Все разделы'?'▦ ':''}${s}</button>`).join('');
	$('#filters').querySelectorAll('button').forEach(b=>b.onclick=()=>{activeSection=b.dataset.section; renderFilters();renderList()})
}

function renderList() {
	let q=$('#search').value.trim().toLowerCase();
	let shown=tasks.filter(t=>(activeSection==='Все разделы'||t.section===activeSection)&&(!q||`${t.id} ${t.title} ${t.text} ${t.section}`.toLowerCase().includes(q)));
	$('#tasklist').innerHTML=shown.length?shown.map(t=>`<button class="taskitem ${current===t.id?'active':''} ${completed.includes(t.id)?'completed':''}" data-id="${t.id}"><span class="tasknum"><span>${t.id}</span></span><span>${t.title}</span></button>`).join(''):`<div class="emptylist">Задания не найдены.</div>`;
	$('#tasklist').querySelectorAll('.taskitem').forEach(b=>b.onclick=()=>load(+b.dataset.id))
}

function load(n) {
	current=n;
	const t=task(n);
	$('#welcome').classList.add('hidden');
	$('#workspace').classList.remove('hidden');
	$('#crumb').textContent=`Главная / ${t.section} / ${t.title}`;
	$('#sectionLabel').textContent=t.section;
	$('#taskTitle').textContent=t.title;
	$('#statement').textContent=t.text;
	$('#done').classList.toggle('checked',completed.includes(n));
	$('#done').textContent=completed.includes(n)?'✓ Выполнено':'✓ Отметить выполненным';
	$('#navnum').textContent=`${n} / 100`;
	$('#theory').innerHTML=`<h2>Ключевая идея</h2><p>${theoryFor(t)}</p><div class="concept"><b>Что изучаем</b><span>${t.section}. Здесь важно понимать, какие процессы участвуют, кто отправитель/получатель данных и где формируется итог.</span></div><div class="concept"><b>Смысл MPI</b><span>MPI — интерфейс для организации взаимодействия процессов. У каждого процесса есть ранг, а данные передаются сообщениями или коллективными операциями.</span></div><div class="concept"><b>На что обратить внимание</b><span>Следи за количеством элементов, типом данных, порядком рангов, коммуникатором и тем, в каких процессах выводится результат.</span></div><h3>Термины</h3><p>${t.section.split(' ').slice(0,5).join(' ')}: ${sectionNote(t)}</p>`;
	$('#algorithm').innerHTML=`<h2>План решения</h2><ol><li>Определить число процессов и ранг текущего процесса.</li><li>Подготовить исходные данные в нужном формате для каждого ранга.</li><li>Выполнить действие MPI, указанное в условии: ${operation(t)}.</li><li>Проверить, в каких процессах должен быть доступен результат.</li><li>Вывести результат в требуемом порядке и убедиться, что все процессы завершили работу.</li></ol><h3>Псевдокод</h3><div class="codebox">MPI_Init\nполучить rank и size\nподготовить данные процесса\n${operation(t)}\nвывести результат\nMPI_Finalize</div><p>Это каркас алгоритма: конкретные вызовы MPI и типы данных выбираются согласно условию.</p>`;
	$('#output').innerHTML='<div class="outputempty">Нажми «Запустить симуляцию», чтобы увидеть результат.</div>';
	$('#values').value=Array.from({length:Math.min(4,parseInt($('#processes').value||4))},(_,i)=>10*(i+1)).join(','); renderList();
	$('#prev').disabled=n<=1;
	$('#next').disabled=n>=100;window.scrollTo({top:0,behavior:'smooth'})
}

function theoryFor(t) {
	let n=t.id;
	if(n<=6) return 'MPI_COMM_WORLD объединяет процессы программы. Ранг — уникальный номер процесса от 0 до K−1. В заданиях этого раздела результат зависит от ранга: условные ветви позволяют выполнять разные действия в разных процессах.';
	if(n<=29) return 'При точечном обмене важно правильно указать буфер, тип и количество данных, ранг получателя/источника, тег и коммуникатор. MPI_Send отправляет, MPI_Recv принимает. Для циклических обменов нужно заранее продумать порядок операций, чтобы избежать взаимной блокировки.' ;
	if(n<=47) return 'Коллективные операции вызываются всеми участниками коммуникатора. Root задаёт корневой процесс для операций распределения/сбора. В вариантах с V-параметрами используются массивы counts и displacements, задающие размеры и смещения фрагментов.';
	if(n<=57) return 'Редукция объединяет значения одинаковых позиций массивов: сумма, минимум, максимум, произведение или операция с индексом. MPI_Reduce возвращает результат корню, MPI_Allreduce — всем, MPI_Scan — частичные результаты по префиксу рангов.';
	if(n<=70) return 'Производные типы позволяют описывать составные структуры данных. MPI_Pack/MPI_Unpack упаковывают несколько значений в буфер, что позволяет передавать наборы с разными типами полей.';
	if(n<=82) return 'Группы задают подмножества процессов, коммуникаторы — контекст взаимодействия. MPI_Comm_split распределяет процессы по группам на основе color и key; коллективные операции выполняются отдельно внутри каждого нового коммуникатора.';
	return 'Виртуальная топология описывает логическую структуру процессов. Декартова топология задаёт координаты и соседей в решётке, графовая — произвольные связи. Сначала создаётся топология, затем определяются соседи/координаты и выполняется обмен.'
}

function sectionNote(t){
	if(t.id<=6)  return 'ранги, size, MPI_COMM_WORLD, ветвление';
	if(t.id<=29) return 'точечные сообщения, source/destination, tag';
	if(t.id<=47) return 'коллективная операция и параметры распределения';
	if(t.id<=57) return 'операция редукции и область результата';
	if(t.id<=70) return 'описание типа/упаковка буфера';
	if(t.id<=82) return 'группа, color, key, новый коммуникатор';
	return 'координаты, соседство, топология и сдвиг'
}

function operation(t){
	if(t.id<=6)  return 'ветвление по rank и вычисления локально';
	if(t.id<=29) return 'MPI_Send / MPI_Recv / MPI_Sendrecv или соответствующая операция из условия';
	if(t.id<=47) return 'коллективный обмен: Bcast, Gather, Scatter, Alltoall';
	if(t.id<=57) return 'коллективная редукция или сканирование';
	if(t.id<=70) return 'пересылка составных данных или упакованного буфера';
	if(t.id<=82) return 'создание группы/коммуникатора и коллективный вызов';
	return 'создание топологии, получение координат/соседей и обмен'
}

function run(){
	let t=task(current),k=+$('#processes').value;
	let vals=$('#values').value.split(',').map(x=>Number(x.trim())).filter(x=>Number.isFinite(x));
	while(vals.length<k)vals.push((vals.length+1)*10);vals=vals.slice(0,k);
	let cards=[];
	const fmt=x=>Array.isArray(x)?x.join(', '):String(x);
	let n=t.id;
	if(n===1)cards=vals.map((v,r)=>[r,`Вход: ${v}`,`Удвоенное: ${v*2}${r===0?` · процессов: ${k}`:''}`]);
	else if(n===2)cards=Array.from({length:k},(_,r)=>[r,r===0?`−${vals[0]}`:`Ранг: ${r}`]);
	else if(n<=6){cards=vals.map((v,r)=>{
		let result;
		if(n===3)result=`${v*2} (${r%2?'вещественная ветвь':'целочисленная ветвь'})`;
		else if(n===4)result=r===0?'Нет действий':`${v*2}`;
		else if(n===5)result=r%2===0?`Сумма набора: ${v+v/2}`:`Среднее (пример набора): ${v}`;
		else result=r===0?`Произведение (пример): ${v*v}`:r%2===0?`Сумма (пример): ${v+v/2}`:`Среднее (пример): ${v}`;
		return[r,fmt(result)]})
	} 
	else if(n<=29){
		cards=vals.map((v,r)=>[r,`Данные: ${v}`,`Обмен/передача по условию MPIBegin${n}.`]);
		if(n===18||n===19)cards=vals.map((v,r)=>[r,`Получено от соседнего: ${vals[(r+(n===18?k-1:1))%k]}`]);
		if(n===20)cards=vals.map((v,r)=>[r,`От предыдущего: ${vals[(r+k-1)%k]} · от следующего: ${vals[(r+1)%k]}`]);
		if(n===21)cards=vals.map((v,r)=>[r,`Получено от процесса, назначенного по N (демо)`]);
		if(n>=22&&n<=25)cards=vals.map((v,r)=>[r,`Полученный фрагмент: ${vals[(r+1)%k]}`]);
		if(n>=26&&n<=29)cards=vals.map((v,r)=>[r,`Приняты данные; сортировка/тег/тип учитываются по условию`]);
	}
	else if(n<=47){
		cards=vals.map((v,r)=>[r,`Вход: ${v}`,`Коллективный обмен выполнен (демо).`]);
		if(n===30||n===31)cards=vals.map((v,r)=>[r,`Broadcast от root: ${vals[0]}`]);
		if(n===32||n===33||n===34)cards=[[0,`Собраны по рангам: ${fmt(vals)}`]];
		if(n>=35&&n<=39)cards=vals.map((v,r)=>[r,`Полученный фрагмент: ${v}`]);
		if(n>=40&&n<=42)cards=vals.map((v,r)=>[r,`Allgather: ${fmt(vals)}`]);
		if(n>=43&&n<=47)cards=vals.map((v,r)=>[r,`All-to-all: данные от ${k} процессов (пример)`]);
	}
	else if(n<=57){
		let f=n===48||n===53?sum:n===49||n===52||n===55?min:n===50||n===54||n===57?max:n===51||n===56?prod:sum;
		cards=vals.map((v,r)=>[r,`Вход: ${v}`,`Результат редукции (позиция): ${f(vals)}`]);
		if(n===48||n===49||n===50)cards=[[0,`Редукция на root: ${fmt(vals.map((v,i)=>n===48?v+vals.reduce((a,b)=>a+b,0):v))}`]];
		if(n===51||n===56)cards=vals.map((v,r)=>[r,`Коллективный результат: ${prod(vals)}`]);
		if(n===53||n===54||n===55)cards=vals.map((v,r)=>[r,`Выделенный результат для ранга ${r}: ${vals[r]}`]);
	}
	else if(n<=70)cards=vals.map((v,r)=>[r,`Составные данные / буфер: [${v}, ${r}, ${v/2}]`,`Передача по производному типу или Pack (учебная модель)`]);
	else if(n<=82)cards=vals.map((v,r)=>[r,`Группа ${r%2===0?'A':'B'}`,`Коммуникатор группы: данные ранга ${r} (${v})`]);
	else cards=vals.map((v,r)=>[r,`Координаты/соседи вычислены по топологии`,n>=95?`Сдвинутое значение: ${vals[(r+1)%k]}`:`Значение: ${v}`]);
	$('#output').innerHTML=`<div class="eyebrow">ВЫВОД СИМУЛЯЦИИ · ${k} ПРОЦЕССА</div><div class="processgrid">${cards.map(c=>`<div class="processcard"><h4>Процесс ${c[0]} · rank ${c[0]}</h4><div class="val">${esc(c[1])}</div>${c[2]?`<p>${esc(c[2])}</p>`:''}</div>`).join('')}</div>`;
}

function sum(a){
	return a.reduce((x,y)=>x+y,0)
}

function min(a){
	return Math.min(...a)
}

function max(a){
	return Math.max(...a)
}

function prod(a){
	return a.reduce((x,y)=>x*y,1)
}

function esc(s){
	return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
}

$('#search').oninput=renderList;
$('#theme').onclick=()=>{document.body.classList.toggle('dark');localStorage.setItem('mpiTheme',document.body.classList.contains('dark')?'dark':'light')};
if(localStorage.getItem('mpiTheme')==='dark')document.body.classList.add('dark');$('#start').onclick=()=>load(1);
$('#home').onclick=()=>{$('#workspace').classList.add('hidden');$('#welcome').classList.remove('hidden')};
$('#done').onclick=()=>{completed.includes(current)?completed=completed.filter(x=>x!==current):completed.push(current);save();load(current)};
$('#run').onclick=run;
$('#prev').onclick=()=>load(current-1);
$('#next').onclick=()=>load(current+1);
$('#clearProgress').onclick=()=>{if(confirm('Сбросить все отметки выполненных заданий?')){
	completed=[];save();load(current)}
};
$('#processes').onchange=()=>{
	let k=+$('#processes').value;
	$('#values').value=Array.from({length:k},(_,i)=>10*(i+1)).join(',')
};
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));
document.querySelectorAll('.tabcontent').forEach(x=>x.classList.add('hidden'));
$('#'+b.dataset.tab).classList.remove('hidden')});
renderFilters();
renderList();
save();

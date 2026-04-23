(async ()=>{
  try {
    const base = 'http://localhost:3001/api';
    const hRes = await fetch(`${base}/health`);
    const h = await hRes.json().catch(()=>null);
    console.log('---health---'); console.log(JSON.stringify(h));

    const gRes = await fetch(`${base}/auth/guest`, { method: 'POST', headers: { 'Content-Type':'application/json' }, body: JSON.stringify({}) });
    const g = await gRes.json();
    console.log('---guest---'); console.log(JSON.stringify(g));

    const token = g?.token;
    console.log('---token---'); console.log(token);

    const farmRes = await fetch(`${base}/farm`, { headers: { 'Authorization': `Bearer ${token}` } });
    const farm = await farmRes.json().catch(()=>null);
    console.log('---farm---'); console.log(JSON.stringify(farm));
  } catch (e) {
    console.error('ERROR', e);
    process.exit(1);
  }
})();

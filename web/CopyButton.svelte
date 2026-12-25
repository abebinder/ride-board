<script>
  let { label, value } = $props();
  let result = $state('');

  async function copy() {
    let ok = true;
    try { await navigator.clipboard.writeText(value); } catch { ok = copyTheOldWay(); }
    result = ok ? 'Copied' : "Couldn't copy";
    setTimeout(() => { result = ''; }, 1800);
  }

  // Plain http on a phone has no clipboard API.
  function copyTheOldWay() {
    const box = document.createElement('textarea');
    box.value = value;
    box.readOnly = true;
    box.style.cssText = 'position:fixed;top:0;opacity:0';
    document.body.append(box);
    box.select();
    const ok = document.execCommand('copy');
    box.remove();
    return ok;
  }
</script>

<button type="button" class="secondary" onclick={copy}>{result || label}</button>

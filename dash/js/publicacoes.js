function updateDateValue(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

function updateDateLabel(ms) {
  return new Intl.DateTimeFormat(document.documentElement.lang || 'pt-BR', {
    dateStyle: 'long',
    timeZone: 'UTC'
  }).format(new Date(ms));
}

function loadImageFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, 1200 / image.naturalWidth, 1200 / image.naturalHeight);
      const canvas = document.createElement('canvas');

      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);

      canvas.toBlob((blob) => {
        if (!blob || blob.size > 2.5 * 1024 * 1024) return reject(new Error('Use uma capa de até 2,5 MB.'));
        resolve(blob);
      }, 'image/png');
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Não foi possível ler essa imagem.'));
    };

    image.src = url;
  });
}

async function pageUpdates(view, token) {
  const head = pageHead('Atualizações', 'Crie e edite os posts que aparecem em globalbot.site/atualizacoes.');

  mount(view, head, el('p', { class: 'muted' }, 'Carregando…'));

  let data;
  try {
    data = await apiRequest('/dash/atualizacoes');
  } catch (error) {
    if (isCurrent(token))
      mount(view, head, emptyState('ri-error-warning-line', 'Não foi possível carregar', error.message));
    return;
  }
  if (!isCurrent(token)) return;

  const body = el('div', { class: 'stack' });
  let editing = null;
  let pendingImage = null;
  let removeImage = false;

  const reload = async () => {
    data = await apiRequest('/dash/atualizacoes');
    if (isCurrent(token)) draw();
  };

  const startEdit = (item) => {
    editing = item;
    pendingImage = null;
    removeImage = false;
    draw();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const form = () => {
    const title = el('input', {
      class: 'input',
      type: 'text',
      maxlength: '100',
      placeholder: 'Título da atualização',
      'aria-label': 'Título',
      value: editing ? editing.titulo : ''
    });
    const description = el(
      'textarea',
      {
        class: 'input upd-area upd-area--short',
        maxlength: '220',
        placeholder: T('Uma frase curta que resume a atualização'),
        'aria-label': 'Descrição'
      },
      editing ? editing.descricao : ''
    );
    const content = el(
      'textarea',
      {
        class: 'input upd-area',
        maxlength: '8000',
        placeholder: T(
          'Conteúdo completo (opcional). Aceita ## título, - lista, **negrito**, `código` e [texto](https://link).'
        ),
        'aria-label': 'Conteúdo'
      },
      editing ? editing.conteudo : ''
    );
    const tag = el(
      'select',
      { class: 'input', 'aria-label': 'Tag' },
      ...data.tags.map((item) => el('option', { value: item.id }, item.nome))
    );
    const date = el('input', {
      class: 'input',
      type: 'date',
      'aria-label': 'Data da atualização',
      value: updateDateValue(editing ? editing.data : Date.now())
    });
    const file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', hidden: true });
    const preview = el('div', { class: 'upd-preview' });
    let published = editing ? editing.publicado : true;

    tag.value = editing ? editing.tag : data.tags[0].id;

    const drawPreview = () => {
      const source = pendingImage ? URL.createObjectURL(pendingImage) : !removeImage && editing && editing.imagem;
      const liberar = pendingImage ? () => URL.revokeObjectURL(source) : null;
      mount(
        preview,
        source
          ? el('img', { src: source, alt: '', onload: liberar, onerror: liberar })
          : el(
              'div',
              { class: 'upd-preview__empty' },
              icon('ri-image-line'),
              el(
                'span',
                {},
                'Sem imagem: o site cria uma capa automática com título, descrição, tag e número do post.'
              )
            )
      );
    };

    const pick = el(
      'button',
      { class: 'btn btn--line', type: 'button' },
      icon('ri-upload-2-line'),
      'Enviar imagem'
    );
    const clear = el(
      'button',
      { class: 'btn btn--line', type: 'button' },
      icon('ri-delete-bin-line'),
      'Remover imagem'
    );

    pick.addEventListener('click', () => file.click());
    clear.addEventListener('click', () => {
      pendingImage = null;
      removeImage = true;
      drawPreview();
    });
    file.addEventListener('change', async () => {
      const chosen = file.files[0];
      if (!chosen) return;
      try {
        pendingImage = await loadImageFile(chosen);
        removeImage = false;
        drawPreview();
      } catch (error) {
        toast(error.message, 'error');
      }
      file.value = '';
    });

    const save = el(
      'button',
      { class: 'btn btn--fill', type: 'button' },
      icon(editing ? 'ri-save-line' : 'ri-send-plane-line'),
      editing ? 'Salvar alterações' : 'Publicar'
    );

    save.addEventListener('click', async () => {
      const payload = {
        titulo: title.value,
        descricao: description.value,
        conteudo: content.value,
        tag: tag.value,
        data: date.value,
        publicado: published
      };
      let body = payload;
      if (pendingImage) {
        body = new FormData();
        body.append('dados', JSON.stringify(payload));
        body.append('imagem', pendingImage, 'capa.png');
      }
      if (removeImage && editing) payload.removerImagem = true;

      save.disabled = true;
      try {
        await apiRequest(editing ? `/dash/atualizacoes/${editing.numero}` : '/dash/atualizacoes', {
          method: editing ? 'PATCH' : 'POST',
          body
        });
        toast(editing ? 'Atualização salva' : 'Atualização publicada');
        editing = null;
        pendingImage = null;
        removeImage = false;
        await reload();
      } catch (error) {
        toast(error.message, 'error');
        save.disabled = false;
      }
    });

    const cancel = editing
      ? el(
          'button',
          {
            class: 'btn btn--line',
            type: 'button',
            onclick: () => {
              editing = null;
              pendingImage = null;
              removeImage = false;
              draw();
            }
          },
          'Cancelar edição'
        )
      : null;

    drawPreview();

    return card(
      editing ? `Editar atualização #${editing.numero}` : 'Nova atualização',
      'Título, descrição, tag, data e imagem de capa. O conteúdo é opcional.',
      el(
        'div',
        { class: 'stack stack--tight' },
        el('label', { class: 'upd-field' }, el('span', {}, 'Título'), title),
        el('label', { class: 'upd-field' }, el('span', {}, 'Descrição'), description),
        el(
          'div',
          { class: 'two' },
          el('label', { class: 'upd-field' }, el('span', {}, 'Tag'), tag),
          el('label', { class: 'upd-field' }, el('span', {}, 'Data da atualização'), date)
        ),
        el('label', { class: 'upd-field' }, el('span', {}, 'Conteúdo'), content),
        el(
          'div',
          { class: 'upd-field' },
          el('span', {}, 'Imagem de capa'),
          preview,
          el(
            'p',
            { class: 'muted' },
            'Use 1200 × 630 px, em PNG, JPG ou WebP. A imagem é reduzida automaticamente.'
          ),
          el('div', { class: 'upd-actions' }, pick, clear),
          file
        ),
        switchRow({
          title: 'Publicado',
          description: 'Desligue para guardar como rascunho, sem aparecer no site.',
          checked: published,
          onChange: async (next) => {
            published = next;
          }
        }),
        el('div', { class: 'upd-actions' }, save, cancel)
      )
    );
  };

  const row = (item) => {
    const open = item.publicado
      ? el(
          'a',
          {
            class: 'btn btn--line btn--small',
            href: `/blog/${item.numero}`,
            target: '_blank',
            rel: 'noopener noreferrer'
          },
          icon('ri-external-link-line'),
          'Ver'
        )
      : null;
    const edit = el(
      'button',
      { class: 'btn btn--line btn--small', type: 'button', onclick: () => startEdit(item) },
      icon('ri-edit-line'),
      'Editar'
    );
    const remove = el(
      'button',
      { class: 'btn btn--line btn--small', type: 'button' },
      icon('ri-delete-bin-line'),
      'Excluir'
    );

    remove.addEventListener('click', async () => {
      if (!confirmDialog(T(`Excluir a atualização #${item.numero}? Essa ação não pode ser desfeita.`))) return;
      try {
        await apiRequest(`/dash/atualizacoes/${item.numero}`, { method: 'DELETE' });
        toast('Atualização excluída');
        if (editing && editing.numero === item.numero) editing = null;
        await reload();
      } catch (error) {
        toast(error.message, 'error');
      }
    });

    const tagName = (data.tags.find((tag) => tag.id === item.tag) || {}).nome || item.tag;

    return el(
      'li',
      { class: 'upd-row' },
      el('span', { class: 'upd-num' }, String(item.numero)),
      el(
        'div',
        { class: 'upd-row__text' },
        el('strong', {}, item.titulo),
        el('span', { class: 'muted' }, `${tagName} · ${updateDateLabel(item.data)}`)
      ),
      item.publicado ? null : badge('Rascunho', 'muted'),
      el('div', { class: 'upd-row__acts' }, open, edit, remove)
    );
  };

  const draw = () => {
    mount(
      body,
      form(),
      data.atualizacoes.length
        ? card(
            'Posts',
            `${data.atualizacoes.length} no total.`,
            el('ul', { class: 'upd-list' }, ...data.atualizacoes.map(row))
          )
        : card(
            null,
            null,
            emptyState(
              'ri-megaphone-line',
              'Nenhuma atualização ainda',
              'Publique a primeira usando o formulário acima.'
            )
          )
    );
  };

  mount(view, head, body);
  draw();
}

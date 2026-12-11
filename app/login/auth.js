(() => {
  const USERS_KEY = 'nextflow.users.v1';
  const SESSION_KEY = 'nextflow.session.v1';
  const RESET_EMAIL_KEY = 'nextflow.password-reset-email.v1';
  const HASH_ITERATIONS = 120000;
  const APP_ROOT = new URL('../../', document.currentScript.src);
  const LOGIN_URL = new URL('app/login/login.html', APP_ROOT).href;
  const STOCK_URL = new URL('app/dashboard/estoque.html', APP_ROOT).href;

  const normalizeCpf = (value) => String(value || '').replace(/\D/g, '');
  const normalizeEmail = (value) => String(value || '').trim().toLowerCase();
  const isValidCpf = (value) => {
    const cpf = normalizeCpf(value);
    if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

    for (let position = 9; position <= 10; position += 1) {
      const sum = Array.from(cpf.slice(0, position)).reduce(
        (total, digit, index) => total + Number(digit) * (position + 1 - index),
        0
      );
      const remainder = (sum * 10) % 11;
      const checkDigit = remainder === 10 ? 0 : remainder;
      if (checkDigit !== Number(cpf[position])) return false;
    }
    return true;
  };

  const readUsers = () => {
    const stored = localStorage.getItem(USERS_KEY);
    if (stored === null) return [];

    let users;
    try {
      users = JSON.parse(stored);
    } catch (error) {
      throw new Error('Os dados de cadastro salvos neste navegador estão inválidos.');
    }
    if (!Array.isArray(users) || users.some((user) =>
      !user || typeof user !== 'object' ||
      typeof user.cpf !== 'string' || typeof user.email !== 'string'
    )) {
      throw new Error('Os dados de cadastro salvos neste navegador estão inválidos.');
    }
    return users;
  };

  const writeUsers = (users) => {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  };

  const requireCrypto = () => {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('A criptografia não está disponível. Abra o sistema em localhost ou em uma conexão segura (HTTPS).');
    }
  };

  const toBase64 = (bytes) => {
    let binary = '';
    bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
    return window.btoa(binary);
  };

  const fromBase64 = (value) => {
    const binary = window.atob(value);
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
  };

  const derivePasswordHash = async (password, salt, iterations = HASH_ITERATIONS) => {
    requireCrypto();
    const material = await window.crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const result = await window.crypto.subtle.deriveBits({
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt,
      iterations
    }, material, 256);
    return new Uint8Array(result);
  };

  const createPasswordRecord = async (password) => {
    requireCrypto();
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const hash = await derivePasswordHash(password, salt);
    return {
      passwordAlgorithm: 'PBKDF2-SHA-256',
      passwordIterations: HASH_ITERATIONS,
      passwordSalt: toBase64(salt),
      passwordHash: toBase64(hash)
    };
  };

  const passwordMatches = async (password, user) => {
    if (user.passwordAlgorithm !== 'PBKDF2-SHA-256' ||
        !Number.isInteger(user.passwordIterations) ||
        user.passwordIterations < 1 ||
        typeof user.passwordSalt !== 'string' ||
        typeof user.passwordHash !== 'string') {
      throw new Error('O cadastro salvo não possui um formato de senha válido.');
    }
    const candidate = await derivePasswordHash(password, fromBase64(user.passwordSalt), user.passwordIterations);
    const expected = fromBase64(user.passwordHash);
    if (candidate.length !== expected.length) return false;

    let difference = 0;
    candidate.forEach((byte, index) => { difference |= byte ^ expected[index]; });
    return difference === 0;
  };

  const register = async ({ name, cpf, email, phone, password, confirmPassword }) => {
    const cleanName = String(name || '').trim();
    const cleanCpf = normalizeCpf(cpf);
    const cleanEmail = normalizeEmail(email);
    const cleanPhone = String(phone || '').trim();

    if (!cleanName || !cleanPhone || !cleanEmail) {
      throw new Error('Preencha todos os campos do cadastro.');
    }
    if (!isValidCpf(cleanCpf)) {
      throw new Error('Informe um CPF válido com 11 números.');
    }
    if (password.length < 8) {
      throw new Error('A senha deve ter pelo menos 8 caracteres.');
    }
    if (password !== confirmPassword) {
      throw new Error('A confirmação de senha não corresponde.');
    }

    const users = readUsers();
    if (users.some((user) => normalizeCpf(user.cpf) === cleanCpf)) {
      throw new Error('Já existe uma conta cadastrada com este CPF.');
    }
    if (users.some((user) => normalizeEmail(user.email) === cleanEmail)) {
      throw new Error('Já existe uma conta cadastrada com este e-mail.');
    }

    const passwordRecord = await createPasswordRecord(password);
    const latestUsers = readUsers();
    if (latestUsers.some((user) => normalizeCpf(user.cpf) === cleanCpf)) {
      throw new Error('Já existe uma conta cadastrada com este CPF.');
    }
    if (latestUsers.some((user) => normalizeEmail(user.email) === cleanEmail)) {
      throw new Error('Já existe uma conta cadastrada com este e-mail.');
    }
    writeUsers([...latestUsers, {
      name: cleanName,
      cpf: cleanCpf,
      email: cleanEmail,
      phone: cleanPhone,
      ...passwordRecord,
      createdAt: new Date().toISOString()
    }]);
  };

  const login = async (cpf, password) => {
    const cleanCpf = normalizeCpf(cpf);
    const user = readUsers().find((item) => normalizeCpf(item.cpf) === cleanCpf);
    if (!user || !(await passwordMatches(password, user))) {
      throw new Error('CPF ou senha inválidos.');
    }

    const session = {
      name: user.name,
      cpf: user.cpf,
      email: user.email,
      createdAt: new Date().toISOString()
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  };

  const startPasswordReset = (email) => {
    const cleanEmail = normalizeEmail(email);
    const user = readUsers().find((item) => normalizeEmail(item.email) === cleanEmail);
    if (!user) {
      throw new Error('Não encontramos uma conta com esse e-mail.');
    }
    sessionStorage.setItem(RESET_EMAIL_KEY, cleanEmail);
  };

  const resetPassword = async (password, confirmPassword) => {
    if (password.length < 8) {
      throw new Error('A senha deve ter pelo menos 8 caracteres.');
    }
    if (password !== confirmPassword) {
      throw new Error('A confirmação de senha não corresponde.');
    }

    const email = normalizeEmail(sessionStorage.getItem(RESET_EMAIL_KEY));
    if (!email) {
      throw new Error('Informe primeiro o e-mail na página de recuperação.');
    }
    const users = readUsers();
    const userIndex = users.findIndex((user) => normalizeEmail(user.email) === email);
    if (userIndex < 0) {
      sessionStorage.removeItem(RESET_EMAIL_KEY);
      throw new Error('A conta associada a este e-mail não foi encontrada.');
    }

    users[userIndex] = { ...users[userIndex], ...await createPasswordRecord(password) };
    writeUsers(users);
    sessionStorage.removeItem(RESET_EMAIL_KEY);
  };

  const getSession = () => {
    const stored = localStorage.getItem(SESSION_KEY);
    if (stored === null) return null;
    try {
      const session = JSON.parse(stored);
      if (!session || typeof session.name !== 'string' || typeof session.cpf !== 'string') {
        throw new Error('Formato de sessão inválido.');
      }
      return session;
    } catch (error) {
      console.error('Não foi possível ler a sessão local.', error);
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
  };

  const logout = () => {
    localStorage.removeItem(SESSION_KEY);
    window.location.replace(LOGIN_URL);
  };

  const protectPage = () => {
    const session = getSession();
    const user = session && readUsers().find((item) =>
      normalizeCpf(item.cpf) === normalizeCpf(session.cpf) &&
      normalizeEmail(item.email) === normalizeEmail(session.email)
    );
    if (!user) {
      localStorage.removeItem(SESSION_KEY);
      window.location.replace(LOGIN_URL);
      return false;
    }

    const nameElement = document.getElementById('current-user-name');
    if (nameElement) nameElement.textContent = user.name;
    const logoutButton = document.getElementById('logout-button');
    if (logoutButton) logoutButton.addEventListener('click', logout);
    return true;
  };

  const showMessage = (form, message, type) => {
    const element = form.querySelector('[data-auth-message]');
    if (!element) return;
    element.textContent = message;
    element.className = `auth-message is-${type}`;
    element.hidden = false;
  };

  const bindForms = () => {
    document.querySelectorAll('[data-auth-form]').forEach((form) => {
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!form.reportValidity()) return;

        const values = new FormData(form);
        const value = (name) => String(values.get(name) || '');
        const button = form.querySelector('button[type="submit"]');
        let completedReset = false;
        if (button) button.disabled = true;
        try {
          switch (form.dataset.authForm) {
            case 'register':
              await register({
                name: value('name'),
                cpf: value('cpf'),
                email: value('email'),
                phone: value('phone'),
                password: value('password'),
                confirmPassword: value('confirmPassword')
              });
              form.reset();
              showMessage(form, 'Cadastro realizado com sucesso. Agora você já pode entrar.', 'success');
              break;
            case 'login':
              await login(value('cpf'), value('password'));
              window.location.replace(STOCK_URL);
              break;
            case 'forgot':
              startPasswordReset(value('email'));
              window.location.assign('redefinir_senha.html');
              break;
            case 'reset':
              await resetPassword(value('password'), value('confirmPassword'));
              form.reset();
              showMessage(form, 'Senha atualizada. Redirecionando para o login...', 'success');
              completedReset = true;
              window.setTimeout(() => window.location.replace('login.html'), 900);
              break;
            default:
              throw new Error('Ação de autenticação inválida.');
          }
        } catch (error) {
          console.error('Falha na operação de autenticação.', error);
          showMessage(form, error instanceof Error ? error.message : 'Não foi possível concluir a operação.', 'error');
        } finally {
          if (button && !completedReset) button.disabled = false;
        }
      });
    });

    if (window.location.pathname.endsWith('/redefinir_senha.html') &&
        !sessionStorage.getItem(RESET_EMAIL_KEY)) {
      const form = document.querySelector('[data-auth-form="reset"]');
      if (form) {
        showMessage(form, 'Antes de redefinir, informe seu e-mail na página de recuperação.', 'error');
        form.querySelectorAll('input, button').forEach((element) => { element.disabled = true; });
      }
    }
  };

  window.Auth = { getSession, logout, protectPage };
  document.addEventListener('DOMContentLoaded', bindForms);
})();

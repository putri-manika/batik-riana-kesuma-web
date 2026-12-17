import {useEffect, useState} from 'react';
import {Link, Navigate, useNavigate} from 'react-router';
import {SHOWROOMS, type ShowroomName} from '@shared/pos';
import {buildNoIndexSeo} from '@shared/seo';
import {Dark, Icon, Light} from '@/components/glaze/icon';
import {Button} from '@/components/glaze/ui/button';
import {Card, CardContent, CardHeader} from '@/components/glaze/ui/card';
import {Field, FieldError, FieldGroup, FieldLabel, Form, FormActions, FormStatus} from '@/components/glaze/ui/field';
import {Input} from '@/components/glaze/ui/input';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '@/components/glaze/ui/select';
import {BrandLogo} from '@/components/site/brand-logo';
import {ParangFrieze} from '@/components/site/parang-frieze';
import {ApiError} from '@/lib/api';
import {authClient, usePosAuth} from '@/lib/auth-client';
import {useLocale} from '@/lib/i18n/locale-context';
import {bootstrapPosOwner, getPosConfig, type PosConfig} from '@/lib/pos-api';
import {useTheme} from '@/lib/theme';
import {usePageSeo} from '@/lib/use-seo';

export function PosLoginPage() {
  const {t, locale, toggleLocale} = useLocale();
  const {theme, toggleTheme} = useTheme();
  const navigate = useNavigate();
  const {user, loading, refresh} = usePosAuth();
  usePageSeo(buildNoIndexSeo(t('pos.loginTitle'), '/pos/masuk', locale));

  const [config, setConfig] = useState<PosConfig | null>(null);
  const [showroom, setShowroom] = useState<ShowroomName>(SHOWROOMS[0]);
  const [pending, setPending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    getPosConfig()
      .then(c => { if (active) setConfig(c); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  if (!loading && user) {
    return <Navigate to="/pos" replace/>;
  }

  const showroomItems = (config?.showrooms ?? SHOWROOMS).map(s => ({value: s, label: s}));
  const needsSetup = Boolean(config?.needsSetup);

  const handleSignIn = async (values: Record<string, unknown>) => {
    setPending(true);
    setErrorMsg(null);
    setFieldErrors({});
    try {
      const email = String(values.email ?? '').trim();
      const password = String(values.password ?? '');
      const res = await authClient.signIn.email({email, password});
      if (res.error) {
        setErrorMsg(t('pos.loginFailed'));
        return;
      }
      await refresh();
      navigate('/pos', {replace: true});
    } catch {
      setErrorMsg(t('pos.loginFailed'));
    } finally {
      setPending(false);
    }
  };

  const handleDemoSignIn = async (role: 'owner' | 'cashier') => {
    setPending(true);
    setErrorMsg(null);
    setFieldErrors({});
    try {
      const credentials = role === 'owner'
        ? {email: 'owner@rianakesuma.id', password: 'BatikRiana2026!'}
        : {email: 'kasir@rianakesuma.id', password: 'KasirSolo2026!'};
      const res = await authClient.signIn.email(credentials);
      if (res.error) {
        setErrorMsg(t('pos.loginFailed'));
        return;
      }
      await refresh();
      navigate('/pos', {replace: true});
    } catch {
      setErrorMsg(t('pos.loginFailed'));
    } finally {
      setPending(false);
    }
  };

  const handleBootstrap = async (values: Record<string, unknown>) => {
    setPending(true);
    setErrorMsg(null);
    setFieldErrors({});
    try {
      const name = String(values.name ?? '').trim();
      const email = String(values.email ?? '').trim();
      const password = String(values.password ?? '');
      await bootstrapPosOwner({name, email, password, showroom});
      const res = await authClient.signIn.email({email, password});
      if (res.error) {
        setErrorMsg(t('pos.loginFailed'));
        return;
      }
      await refresh();
      navigate('/pos', {replace: true});
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      setFieldErrors(Object.fromEntries((apiErr?.details ?? []).map(d => [d.field, d.message])));
      setErrorMsg(apiErr?.message ?? t('pos.loginFailed'));
    } finally {
      setPending(false);
    }
  };

  return <div className="flex flex-1 flex-col">
    <ParangFrieze/>
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex items-center justify-between gap-2">
          <Link to="/" className="rounded-tag"><BrandLogo variant="wordmark" className="h-7"/></Link>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t('theme.toLight') : t('theme.toDark')}
            >
              <Icon icon={theme === 'dark' ? Light : Dark}/>
            </Button>
            <Button variant="ghost" size="sm" onClick={toggleLocale} aria-label={t('lang.switch')}>
              {locale === 'id' ? 'EN' : 'ID'}
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <h1 className="type-heading text-text-1">{needsSetup ? t('pos.setupTitle') : t('pos.loginTitle')}</h1>
          </CardHeader>
          <CardContent>
            {needsSetup
              ? <Form pending={pending} onFormSubmit={handleBootstrap} errors={fieldErrors}>
                  <FieldGroup>
                    <Field name="name" validate={v => (typeof v === 'string' && v.trim().length >= 2 ? null : t('checkout.nameShort'))}>
                      <FieldLabel>{t('pos.name')}</FieldLabel>
                      <Input autoComplete="name"/>
                      <FieldError/>
                    </Field>
                    <Field name="email" validate={v => (typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? null : t('checkout.emailInvalid'))}>
                      <FieldLabel>{t('pos.email')}</FieldLabel>
                      <Input type="email" autoComplete="email"/>
                      <FieldError/>
                    </Field>
                    <Field name="password" validate={v => (typeof v === 'string' && v.length >= 8 ? null : 'Minimal 8 karakter.')}>
                      <FieldLabel>{t('pos.password')}</FieldLabel>
                      <Input mode="password" autoComplete="new-password"/>
                      <FieldError/>
                    </Field>
                    <Field name="showroom">
                      <FieldLabel>{t('pos.showroom')}</FieldLabel>
                      <Select items={showroomItems} value={showroom} onValueChange={v => v && setShowroom(v as ShowroomName)}>
                        <SelectTrigger aria-label={t('pos.showroom')}><SelectValue/></SelectTrigger>
                        <SelectContent>
                          {showroomItems.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </Field>
                  </FieldGroup>
                  {errorMsg && <FormStatus status="fail">{errorMsg}</FormStatus>}
                  <FormActions className="justify-end pt-2">
                    <Button type="submit" pending={pending} pendingLabel={t('pos.creating')}>{t('pos.createOwner')}</Button>
                  </FormActions>
                </Form>
              : <Form pending={pending} onFormSubmit={handleSignIn} errors={fieldErrors}>
                  <FieldGroup>
                    <Field name="email" validate={v => (typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? null : t('checkout.emailInvalid'))}>
                      <FieldLabel>{t('pos.email')}</FieldLabel>
                      <Input type="email" autoComplete="username"/>
                      <FieldError/>
                    </Field>
                    <Field name="password" validate={v => (typeof v === 'string' && v.length >= 1 ? null : 'Kata sandi wajib diisi.')}>
                      <FieldLabel>{t('pos.password')}</FieldLabel>
                      <Input mode="password" autoComplete="current-password"/>
                      <FieldError/>
                    </Field>
                  </FieldGroup>
                  {errorMsg && <FormStatus status="fail">{errorMsg}</FormStatus>}
                  <FormActions className="justify-end pt-2">
                    <Button type="submit" pending={pending} pendingLabel={t('pos.signingIn')}>{t('pos.signIn')}</Button>
                  </FormActions>
                  {config?.demoAvailable && <div className="flex flex-wrap gap-2 border-t border-line-faint pt-3">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={pending}
                      onClick={() => void handleDemoSignIn('owner')}
                    >{t('pos.demoOwner')}</Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={pending}
                      onClick={() => void handleDemoSignIn('cashier')}
                    >{t('pos.demoCashier')}</Button>
                  </div>}
                </Form>}
          </CardContent>
        </Card>

        <Button render={<Link to="/"/>} nativeButton={false} variant="ghost" size="sm" className="self-center">
          {t('pos.backToStore')}
        </Button>
      </div>
    </div>
  </div>;
}

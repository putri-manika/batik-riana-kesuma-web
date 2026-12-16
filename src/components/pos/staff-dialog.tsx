import {useEffect, useState} from 'react';
import {SHOWROOMS, type PosUser, type ShowroomName, type StaffMember, type StaffRole} from '@shared/pos';
import {Icon, TrashCan} from '@/components/glaze/icon';
import {Badge} from '@/components/glaze/ui/badge';
import {Button} from '@/components/glaze/ui/button';
import {Field, FieldError, FieldGroup, FieldLabel, Form, FormActions, FormStatus} from '@/components/glaze/ui/field';
import {Input} from '@/components/glaze/ui/input';
import {Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle} from '@/components/glaze/ui/item';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '@/components/glaze/ui/select';
import {Sheet, SheetBody, SheetContent, SheetHeader, SheetSection, SheetTitle} from '@/components/glaze/ui/sheet';
import {toast} from '@/components/glaze/ui/toast';
import {ApiError} from '@/lib/api';
import {useLocale} from '@/lib/i18n/locale-context';
import {createStaff, deleteStaff, listStaff, updateStaff} from '@/lib/pos-api';

export function StaffDialog({
  open,
  onOpenChange,
  currentUser,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentUser: PosUser;
}) {
  const {t} = useLocale();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [role, setRole] = useState<StaffRole>('cashier');
  const [showroom, setShowroom] = useState<ShowroomName>(SHOWROOMS[0]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    let active = true;
    listStaff()
      .then(res => { if (active) setStaff(res.items); })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [open]);

  const roleItems = [
    {value: 'cashier', label: t('pos.roleCashier')},
    {value: 'owner', label: t('pos.roleOwner')},
  ];
  const showroomItems = SHOWROOMS.map(s => ({value: s, label: s}));

  const handleAdd = async (values: Record<string, unknown>) => {
    setPending(true);
    setErrorMsg(null);
    setFieldErrors({});
    try {
      const name = String(values.name ?? '').trim();
      const email = String(values.email ?? '').trim();
      const password = String(values.password ?? '');
      const {user} = await createStaff({name, email, password, role, showroom});
      setStaff(prev => [...prev, user]);
      setFormKey(k => k + 1);
      setRole('cashier');
      toast.success(t('pos.staffAdded', {name: user.name}));
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      setFieldErrors(Object.fromEntries((apiErr?.details ?? []).map(d => [d.field, d.message])));
      setErrorMsg(apiErr?.message ?? 'Gagal menambah staf.');
    } finally {
      setPending(false);
    }
  };

  const handleShowroomChange = async (member: StaffMember, nextShowroom: ShowroomName) => {
    try {
      const {user} = await updateStaff(member.id, {showroom: nextShowroom});
      setStaff(prev => prev.map(s => (s.id === user.id ? user : s)));
    } catch (err) {
      toast.fail(err instanceof ApiError ? err.message : 'Gagal memperbarui staf.');
    }
  };

  const handleDelete = async (member: StaffMember) => {
    try {
      await deleteStaff(member.id);
      setStaff(prev => prev.filter(s => s.id !== member.id));
      toast.success(t('pos.staffRemoved'));
    } catch (err) {
      toast.fail(err instanceof ApiError ? err.message : 'Gagal menghapus staf.');
    }
  };

  return <Sheet open={open} onOpenChange={onOpenChange}>
    <SheetContent side="end">
      <SheetHeader>
        <SheetTitle>{t('pos.staffTitle')}</SheetTitle>
      </SheetHeader>
      <SheetBody className="flex flex-col gap-6">
        <SheetSection title={t('pos.staffTitle')}>
          <ItemGroup>
            {staff.map(member => <Item key={member.id}>
              <ItemContent>
                <ItemTitle>
                  <span>{member.name}</span>
                  <Badge variant={member.role === 'owner' ? 'ok' : 'neutral'} size="sm">
                    {member.role === 'owner' ? t('pos.roleOwner') : t('pos.roleCashier')}
                  </Badge>
                </ItemTitle>
                <ItemDescription>{member.email}</ItemDescription>
                <div className="pt-1">
                  <Select
                    size="sm"
                    items={showroomItems}
                    value={member.showroom}
                    onValueChange={v => v && void handleShowroomChange(member, v as ShowroomName)}
                  >
                    <SelectTrigger size="sm" aria-label={t('pos.showroom')}><SelectValue/></SelectTrigger>
                    <SelectContent>
                      {showroomItems.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </ItemContent>
              <ItemActions>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={member.id === currentUser.id || loading}
                  aria-label={t('pos.removeStaff')}
                  onClick={() => void handleDelete(member)}
                >
                  <Icon icon={TrashCan}/>
                </Button>
              </ItemActions>
            </Item>)}
          </ItemGroup>
        </SheetSection>

        <SheetSection title={t('pos.addStaff')}>
          <Form key={formKey} pending={pending} onFormSubmit={handleAdd} errors={fieldErrors}>
            <FieldGroup>
              <Field name="name" validate={v => (typeof v === 'string' && v.trim().length >= 2 ? null : t('checkout.nameShort'))}>
                <FieldLabel>{t('pos.name')}</FieldLabel>
                <Input autoComplete="off"/>
                <FieldError/>
              </Field>
              <Field name="email" validate={v => (typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? null : t('checkout.emailInvalid'))}>
                <FieldLabel>{t('pos.email')}</FieldLabel>
                <Input type="email" autoComplete="off"/>
                <FieldError/>
              </Field>
              <Field name="password" validate={v => (typeof v === 'string' && v.length >= 8 ? null : 'Minimal 8 karakter.')}>
                <FieldLabel>{t('pos.password')}</FieldLabel>
                <Input mode="password" autoComplete="new-password"/>
                <FieldError/>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field name="role">
                  <FieldLabel>{t('pos.role')}</FieldLabel>
                  <Select items={roleItems} value={role} onValueChange={v => v && setRole(v as StaffRole)}>
                    <SelectTrigger aria-label={t('pos.role')}><SelectValue/></SelectTrigger>
                    <SelectContent>
                      {roleItems.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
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
              </div>
            </FieldGroup>
            {errorMsg && <FormStatus status="fail">{errorMsg}</FormStatus>}
            <FormActions className="justify-end pt-1">
              <Button type="submit" size="sm" pending={pending} pendingLabel={t('pos.creating')}>{t('pos.addStaff')}</Button>
            </FormActions>
          </Form>
        </SheetSection>
      </SheetBody>
    </SheetContent>
  </Sheet>;
}

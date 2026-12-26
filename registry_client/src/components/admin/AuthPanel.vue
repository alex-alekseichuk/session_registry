<script setup>
import { computed, ref } from 'vue';
import { useAuthStore } from '../../stores/auth';
import { ApiError } from '../../api/client';
import Card from '../ui/card.vue';
import CardHeader from '../ui/card-header.vue';
import CardTitle from '../ui/card-title.vue';
import CardContent from '../ui/card-content.vue';
import Separator from '../ui/separator.vue';
import Form from '../ui/form.vue';
import FormItem from '../ui/form-item.vue';
import FormLabel from '../ui/form-label.vue';
import FormMessage from '../ui/form-message.vue';
import Input from '../ui/input.vue';
import Button from '../ui/button.vue';
import Loader from '../ui/loader.vue';

const auth = useAuthStore();
const showSmsStep = computed(() => auth.pendingAdminId !== null);

// --- register form ---
const register = ref({ first_name: '', last_name: '', phone: '', org_name: '' });
const registerBusy = ref(false);
const registerError = ref('');

async function submitRegister(event) {
  event.preventDefault();
  registerError.value = '';
  registerBusy.value = true;
  try {
    await auth.register({
      first_name: register.value.first_name.trim(),
      last_name: register.value.last_name.trim(),
      phone: register.value.phone.trim(),
      org_name: register.value.org_name.trim(),
    });
  } catch (err) {
    registerError.value = err instanceof ApiError ? err.message : 'Registration failed';
  } finally {
    registerBusy.value = false;
  }
}

// --- login form ---
const login = ref({ phone: '' });
const loginBusy = ref(false);
const loginError = ref('');

async function submitLogin(event) {
  event.preventDefault();
  loginError.value = '';
  loginBusy.value = true;
  try {
    await auth.login(login.value.phone.trim());
  } catch (err) {
    loginError.value = err instanceof ApiError ? err.message : 'Login failed';
  } finally {
    loginBusy.value = false;
  }
}

// --- SMS code form ---
const smsCode = ref('');
const smsBusy = ref(false);
const smsError = ref('');

async function submitSms(event) {
  event.preventDefault();
  smsError.value = '';
  smsBusy.value = true;
  try {
    await auth.checkSmsCode(smsCode.value.trim());
  } catch (err) {
    smsError.value = err instanceof ApiError ? err.message : 'SMS code check failed';
  } finally {
    smsBusy.value = false;
  }
}
</script>

<template>
  <div class="flex min-h-screen items-center justify-center p-6">
    <div class="w-full max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>Admin access</CardTitle>
        </CardHeader>
        <CardContent>
          <template v-if="!showSmsStep">
            <div class="grid gap-6 sm:grid-cols-2">
              <form @submit.prevent="submitRegister" class="flex flex-col gap-4">
                <h3 class="text-base font-medium">Register</h3>
                <FormItem>
                  <FormLabel for="reg-first-name">First name</FormLabel>
                  <Input id="reg-first-name" v-model="register.first_name" required />
                </FormItem>
                <FormItem>
                  <FormLabel for="reg-last-name">Last name</FormLabel>
                  <Input id="reg-last-name" v-model="register.last_name" required />
                </FormItem>
                <FormItem>
                  <FormLabel for="reg-phone">Phone</FormLabel>
                  <Input id="reg-phone" v-model="register.phone" required />
                </FormItem>
                <FormItem>
                  <FormLabel for="reg-org">Org. name</FormLabel>
                  <Input id="reg-org" v-model="register.org_name" />
                </FormItem>
                <FormMessage v-if="registerError">{{ registerError }}</FormMessage>
                <Button type="submit" :disabled="registerBusy" class="mt-1">
                  <Loader v-if="registerBusy" />
                  Register
                </Button>
              </form>

              <Separator orientation="vertical" class="hidden sm:flex" />

              <form @submit.prevent="submitLogin" class="flex flex-col gap-4">
                <h3 class="text-base font-medium">Login</h3>
                <FormItem>
                  <FormLabel for="login-phone">Phone</FormLabel>
                  <Input id="login-phone" v-model="login.phone" required />
                </FormItem>
                <FormMessage v-if="loginError">{{ loginError }}</FormMessage>
                <Button type="submit" :disabled="loginBusy" class="mt-1">
                  <Loader v-if="loginBusy" />
                  Login
                </Button>
              </form>
            </div>
          </template>

          <template v-else>
            <form @submit.prevent="submitSms" class="flex flex-col gap-4">
              <h3 class="text-base font-medium">Check SMS code</h3>
              <p class="text-sm text-muted-foreground">
                Enter the SMS code sent to your phone.
              </p>
              <FormItem>
                <FormLabel for="sms-code">SMS Code</FormLabel>
                <Input id="sms-code" v-model="smsCode" required />
              </FormItem>
              <FormMessage v-if="smsError">{{ smsError }}</FormMessage>
              <Button type="submit" :disabled="smsBusy" class="mt-1">
                <Loader v-if="smsBusy" />
                Verify code
              </Button>
            </form>
          </template>
        </CardContent>
      </Card>
    </div>
  </div>
</template>

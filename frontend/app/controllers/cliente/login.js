import Controller from '@ember/controller';

// return: página a la que se vuelve después de iniciar sesión.
export default class LoginController extends Controller {
  queryParams = ['return', 'registered', 'passwordChanged', 'logout'];
  return = null;
  registered = null;
  passwordChanged = null;
  logout = null;

  get params() {
    const { registered, passwordChanged, logout } = this;
    return { return: this.return, registered, passwordChanged, logout };
  }
}

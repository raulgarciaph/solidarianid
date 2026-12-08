import { Controller, Get, Render, Redirect } from '@nestjs/common';

@Controller()
export class HomeController {
  // Ruta raíz redirige a /home
  @Get()
  @Redirect('/home', 301)
  getRoot() {}

  @Get('home')
  @Render('home')
  getHome() {
    return {
      title: 'Inicio - SolidarianID',
      pageTitle: 'SolidarianID Platform',
    };
  }
}

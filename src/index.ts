import { NgModule } from '@angular/core'
import { CommonModule } from '@angular/common'
import { FormsModule } from '@angular/forms'
import TabbyCoreModule, { ConfigProvider } from 'tabby-core'
import { SettingsTabProvider } from 'tabby-settings'
import { PasswordStorageService, SSHProfileImporter } from 'tabby-ssh'

import { KeePassConfigProvider } from './config'
import { KeePassSettingsTabProvider } from './settings'
import { KeePassSettingsTabComponent } from './components/keepassSettingsTab.component'
import { KeePassProfileImporter } from './services/keepassProfileImporter.service'
import { KeePassPasswordStorageService } from './services/keepassPasswordStorage.service'

export { KeePassService } from './services/keepass.service'
@NgModule({
    imports: [
        CommonModule,
        FormsModule,
        TabbyCoreModule,
    ],
    providers: [
        { provide: ConfigProvider, useClass: KeePassConfigProvider, multi: true },
        { provide: SettingsTabProvider, useClass: KeePassSettingsTabProvider, multi: true },
        { provide: PasswordStorageService, useClass: KeePassPasswordStorageService },
        { provide: SSHProfileImporter, useExisting: KeePassProfileImporter, multi: true },
    ],
    declarations: [
        KeePassSettingsTabComponent,
    ],
})
export default class KeePassSSHModule {}

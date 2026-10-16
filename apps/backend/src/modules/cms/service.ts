import { MedusaService } from "@medusajs/framework/utils"
import BankAccount from "./models/bank-account"
import BrandSetting from "./models/brand-setting"
import EmailSetting from "./models/email-setting"
import HomeSection from "./models/home-section"
import SiteMessage from "./models/site-message"
import StoreInfo from "./models/store-info"
import ThemeSetting from "./models/theme-setting"

class CmsModuleService extends MedusaService({
  HomeSection,
  BankAccount,
  BrandSetting,
  EmailSetting,
  SiteMessage,
  StoreInfo,
  ThemeSetting,
}) {}

export default CmsModuleService

// src/components/Layout/Layout.jsx - Fixed version with complete equipment details in search

"use client";

import { useState, useEffect } from "react";
import {
  Layout as AntLayout,
  Menu,
  Badge,
  Dropdown,
  Avatar,
  Button,
  Input,
  Modal,
  Card,
  Spin,
  Empty,
  Tooltip,
  Divider,
  Tag,
} from "antd";
import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  FiHome,
  FiSettings,
  FiFileText,
  FiLayers,
  FiLogOut,
  FiSearch,
  FiTool,
  FiClock,
  FiMenu,
  FiX,
  FiBell,
  FiUser,
  FiMap,
  FiMapPin,
  FiMonitor,
  FiCpu,
  FiHardDrive,
  FiImage,
} from "react-icons/fi";
import { logout } from "../../store/slices/authSlice";
import {
  scanQRCode,
  getFilteredEquipment,
} from "../../store/slices/equipmentSlice";
import { LogoDark, LogoLight } from "../../../public";
import { inventoryTypes } from "../../constants";

const { Header, Sider, Content } = AntLayout;

const Layout = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [searchModalVisible, setSearchModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [selectedEquipment, setSelectedEquipment] = useState(null);
  const [searchValue, setSearchValue] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [mobileMenuVisible, setMobileMenuVisible] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { user, userActions } = useSelector((state) => state.auth);
  const { theme } = useSelector((state) => state.settings);
  const { myEquipments } = useSelector((state) => state.equipment);
  const { rooms } = useSelector((state) => state.university);

  const count = myEquipments?.length || 0;

  const getPageTitle = () => {
    const titles = {
      "/": "Главная страница",
      "/characteristics": "Характеристики",
      "/contracts": "Договоры",
      "/added": "Добавленные",
      "/repairs": "Ремонт оборудования",
      "/settings": "Настройки",
    };
    return titles[location.pathname] || "iMaster";
  };

  const menuItems = [
    {
      key: "/",
      icon: <FiHome className="text-lg" />,
      label: "Главная страница",
    },
    {
      key: "/characteristics",
      icon: <FiLayers className="text-lg" />,
      label: "Характеристики",
    },
    {
      key: "/contracts",
      icon: <FiFileText className="text-lg" />,
      label: "Договоры",
    },
    {
      key: "/added",
      icon: <FiLayers className="text-lg" />,
      label: "Добавленные",
      badge: count || 0,
    },
    {
      key: "/repairs",
      icon: <FiTool className="text-lg" />,
      label: "Ремонт",
    },
    {
      key: "/settings",
      icon: <FiSettings className="text-lg" />,
      label: "Настройки",
    },
  ];

  const handleMenuClick = ({ key }) => {
    navigate(key);
    setMobileMenuVisible(false);
  };

  const handleLogout = () => {
    Modal.confirm({
      title: "Подтвердите выход",
      content: "Вы уверены, что хотите выйти из системы?",
      okText: "Да, выйти",
      cancelText: "Отмена",
      okType: "danger",
      onOk() {
        dispatch(logout());
      },
      onCancel() {
        console.log("Logout cancelled");
      },
    });
  };

  const handleSearch = async () => {
    setSearchLoading(true);
    if (!searchValue.trim()) return;

    const results = myEquipments.filter(
      (c) => c.inn.slice(0, searchValue.length) == searchValue
    );

    setSearchResults(results);
    setSearchLoading(false);
    setSearchModalVisible(true);
  };

  const handleEquipmentDetails = (equipment) => {
    setSelectedEquipment(equipment);
    setDetailModalVisible(true);
    setSearchModalVisible(false);
  };

  const formatTimeAgo = (dateString) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((now - date) / 1000);

    if (diffInSeconds < 60) return "Только что";

    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `${diffInMinutes} мин назад`;

    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours} ч назад`;

    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays} д назад`;

    const diffInWeeks = Math.floor(diffInDays / 7);
    if (diffInWeeks < 4) return `${diffInWeeks} нед назад`;

    const diffInMonths = Math.floor(diffInDays / 30);
    return `${diffInMonths} мес назад`;
  };

  const renderUserActions = () => {
    if (!userActions || userActions.length === 0) {
      return (
        <div className="text-center py-8 text-gray-500">
          <FiClock className="text-2xl mb-2 mx-auto" />
          <p className="text-sm">Нет последних действий</p>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {userActions.slice(0, 5).map((action, index) => (
          <div
            key={index}
            className="flex items-center space-x-3 p-3 bg-white rounded-lg border hover:shadow-sm transition-shadow cursor-pointer"
          >
            <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <FiClock className="text-indigo-600 text-sm" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm text-gray-800 truncate">
                {action.action ||
                  action.description ||
                  "Действие с оборудованием"}
              </div>
              <div className="text-xs text-gray-500">
                {action.created_at
                  ? formatTimeAgo(action.created_at)
                  : "Недавно"}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const userMenuItems = [
    {
      key: "profile",
      icon: <FiUser />,
      label: "Профиль",
      onClick: () => navigate("/settings"),
    },
    {
      key: "logout",
      icon: <FiLogOut />,
      label: "Выйти",
      onClick: handleLogout,
    },
  ];

  const getStatusColor = (status) => {
    const colors = {
      NEW: "bg-green-100 text-green-600",
      WORKING: "bg-indigo-100 text-indigo-600",
      NEEDS_REPAIR: "bg-orange-100 text-orange-600",
      DISPOSED: "bg-gray-100 text-gray-600",
    };
    return colors[status] || "bg-gray-100 text-gray-600";
  };

  const getStatusText = (status) => {
    const texts = {
      NEW: "Новое",
      WORKING: "Работает",
      NEEDS_REPAIR: "Требуется ремонт",
      DISPOSED: "Утилизировано",
    };
    return texts[status] || status;
  };

  // Helper function to render technical specifications
  const renderTechnicalSpecs = (equipment) => {
    const typeName =
      equipment.type_data?.name?.toLowerCase() ||
      inventoryTypes.find((c) => c.id == equipment.type)?.name?.toLowerCase() ||
      "";

    // Computer, Notebook, Monoblok specifications
    if (
      typeName.includes("компьютер") ||
      typeName.includes("ноутбук") ||
      typeName.includes("моноблок")
    ) {
      const spec =
        equipment.computer_specification_data ||
        equipment.notebook_specification_data ||
        equipment.monoblok_specification_data ||
        equipment.computer_details ||
        equipment.notebook_char ||
        equipment.monoblok_char;

      if (spec) {
        return (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium mb-3 flex items-center">
              <FiCpu className="mr-2" />
              Технические характеристики
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              {spec.cpu && (
                <div>
                  <span className="text-gray-600">Процессор:</span>
                  <div className="font-medium">{spec.cpu}</div>
                </div>
              )}
              {spec.ram && (
                <div>
                  <span className="text-gray-600">ОЗУ:</span>
                  <div className="font-medium">{spec.ram}</div>
                </div>
              )}
              {(spec.storage ||
                (spec.disk_specifications &&
                  spec.disk_specifications.length > 0)) && (
                <div>
                  <span className="text-gray-600">Накопитель:</span>
                  <div className="font-medium">
                    {spec.disk_specifications &&
                    spec.disk_specifications.length > 0
                      ? spec.disk_specifications
                          .map(
                            (disk) => `${disk.capacity_gb}GB ${disk.disk_type}`
                          )
                          .join(", ")
                      : spec.storage}
                  </div>
                </div>
              )}
              {spec.gpu_specifications &&
                spec.gpu_specifications.length > 0 && (
                  <div>
                    <span className="text-gray-600">Видеокарта:</span>
                    <div className="font-medium">
                      {spec.gpu_specifications
                        .map((gpu) => gpu.model)
                        .join(", ")}
                    </div>
                  </div>
                )}
              {(spec.monitor_size || spec.screen_size) && (
                <div>
                  <span className="text-gray-600">Размер экрана:</span>
                  <div className="font-medium">
                    {spec.monitor_size || spec.screen_size}"
                  </div>
                </div>
              )}
              <div>
                <span className="text-gray-600">Периферия:</span>
                <div className="font-medium">
                  Клавиатура: {spec.has_keyboard ? "✓" : "✗"}, Мышь:{" "}
                  {spec.has_mouse ? "✓" : "✗"}
                </div>
              </div>
            </div>
          </div>
        );
      }
    }

    // Projector specifications
    if (typeName.includes("проектор")) {
      const spec =
        equipment.projector_specification_data || equipment.projector_char;
      if (spec) {
        return (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium mb-3">Характеристики проектора</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              {spec.model && (
                <div>
                  <span className="text-gray-600">Модель:</span>{" "}
                  <span className="font-medium">{spec.model}</span>
                </div>
              )}
              {spec.lumens && (
                <div>
                  <span className="text-gray-600">Яркость:</span>{" "}
                  <span className="font-medium">{spec.lumens} люмен</span>
                </div>
              )}
              {spec.resolution && (
                <div>
                  <span className="text-gray-600">Разрешение:</span>{" "}
                  <span className="font-medium">{spec.resolution}</span>
                </div>
              )}
              {spec.throw_type && (
                <div>
                  <span className="text-gray-600">Тип проекции:</span>{" "}
                  <span className="font-medium">{spec.throw_type}</span>
                </div>
              )}
            </div>
          </div>
        );
      }
    }

    // Printer specifications
    if (typeName.includes("принтер")) {
      const spec =
        equipment.printer_specification_data || equipment.printer_char;
      if (spec) {
        return (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium mb-3">Характеристики принтера</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              {spec.model && (
                <div>
                  <span className="text-gray-600">Модель:</span>{" "}
                  <span className="font-medium">{spec.model}</span>
                </div>
              )}
              <div>
                <span className="text-gray-600">Цветная печать:</span>{" "}
                <span className="font-medium">{spec.color ? "Да" : "Нет"}</span>
              </div>
              <div>
                <span className="text-gray-600">Двусторонняя печать:</span>{" "}
                <span className="font-medium">
                  {spec.duplex ? "Да" : "Нет"}
                </span>
              </div>
            </div>
          </div>
        );
      }
    }

    // TV specifications
    if (typeName.includes("телевизор")) {
      const spec = equipment.tv_specification_data || equipment.tv_char;
      if (spec) {
        return (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium mb-3">Характеристики телевизора</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              {spec.model && (
                <div>
                  <span className="text-gray-600">Модель:</span>{" "}
                  <span className="font-medium">{spec.model}</span>
                </div>
              )}
              {spec.screen_size && (
                <div>
                  <span className="text-gray-600">Размер экрана:</span>{" "}
                  <span className="font-medium">{spec.screen_size}"</span>
                </div>
              )}
              {spec.resolution && (
                <div>
                  <span className="text-gray-600">Разрешение:</span>{" "}
                  <span className="font-medium">{spec.resolution}</span>
                </div>
              )}
              {spec.panel_type && (
                <div>
                  <span className="text-gray-600">Тип матрицы:</span>{" "}
                  <span className="font-medium">{spec.panel_type}</span>
                </div>
              )}
            </div>
          </div>
        );
      }
    }

    // Router specifications
    if (typeName.includes("роутер")) {
      const spec = equipment.router_specification_data || equipment.router_char;
      if (spec) {
        return (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium mb-3">Характеристики роутера</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              {spec.model && (
                <div>
                  <span className="text-gray-600">Модель:</span>{" "}
                  <span className="font-medium">{spec.model}</span>
                </div>
              )}
              {spec.ports && (
                <div>
                  <span className="text-gray-600">Количество портов:</span>{" "}
                  <span className="font-medium">{spec.ports}</span>
                </div>
              )}
              {spec.wifi_standart && (
                <div>
                  <span className="text-gray-600">WiFi стандарт:</span>{" "}
                  <span className="font-medium">{spec.wifi_standart}</span>
                </div>
              )}
            </div>
          </div>
        );
      }
    }

    // Monitor specifications
    if (typeName.includes("монитор")) {
      const spec =
        equipment.monitor_specification_data || equipment.monitor_char;
      if (spec) {
        return (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium mb-3">Характеристики монитора</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              {spec.model && (
                <div>
                  <span className="text-gray-600">Модель:</span>{" "}
                  <span className="font-medium">{spec.model}</span>
                </div>
              )}
              {spec.screen_size && (
                <div>
                  <span className="text-gray-600">Размер экрана:</span>{" "}
                  <span className="font-medium">{spec.screen_size}"</span>
                </div>
              )}
              {spec.resolution && (
                <div>
                  <span className="text-gray-600">Разрешение:</span>{" "}
                  <span className="font-medium">{spec.resolution}</span>
                </div>
              )}
              {spec.panel_type && (
                <div>
                  <span className="text-gray-600">Тип матрицы:</span>{" "}
                  <span className="font-medium">{spec.panel_type}</span>
                </div>
              )}
              {spec.refresh_rate && (
                <div>
                  <span className="text-gray-600">Частота обновления:</span>{" "}
                  <span className="font-medium">{spec.refresh_rate} Hz</span>
                </div>
              )}
            </div>
          </div>
        );
      }
    }

    // Whiteboard specifications
    if (typeName.includes("доска")) {
      const spec =
        equipment.whiteboard_specification_data || equipment.whiteboard_char;
      if (spec) {
        return (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium mb-3">Характеристики доски</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              {spec.model && (
                <div>
                  <span className="text-gray-600">Модель:</span>{" "}
                  <span className="font-medium">{spec.model}</span>
                </div>
              )}
              {spec.screen_size && (
                <div>
                  <span className="text-gray-600">Размер:</span>{" "}
                  <span className="font-medium">{spec.screen_size}"</span>
                </div>
              )}
              {spec.touch_type && (
                <div>
                  <span className="text-gray-600">Тип касания:</span>{" "}
                  <span className="font-medium">{spec.touch_type}</span>
                </div>
              )}
            </div>
          </div>
        );
      }
    }

    // Extender specifications
    if (typeName.includes("удлинитель")) {
      const spec =
        equipment.extender_specification_data || equipment.extender_char;
      if (spec) {
        return (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium mb-3">Характеристики удлинителя</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              {spec.model && (
                <div>
                  <span className="text-gray-600">Модель:</span>{" "}
                  <span className="font-medium">{spec.model}</span>
                </div>
              )}
              {spec.ports && (
                <div>
                  <span className="text-gray-600">Количество портов:</span>{" "}
                  <span className="font-medium">{spec.ports}</span>
                </div>
              )}
              {spec.length && (
                <div>
                  <span className="text-gray-600">Длина кабеля:</span>{" "}
                  <span className="font-medium">{spec.length} м</span>
                </div>
              )}
            </div>
          </div>
        );
      }
    }

    return null;
  };

  return (
    <AntLayout className="min-h-screen">
      {/* Left Sidebar */}
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        className="!bg-white border-r border-gray-100 hidden lg:block"
        width={280}
        breakpoint="lg"
        collapsedWidth="0"
      >
        {/* Logo */}
        <div className="h-16 flex items-center px-6 border-b border-gray-100">
          <div className="flex items-center space-x-3">
            <img src={theme == "dark" ? LogoDark : LogoLight} />
          </div>
        </div>

        {/* Menu */}
        <div className="py-4 pr-4">
          <Menu
            mode="inline"
            selectedKeys={[location.pathname]}
            className="border-none bg-transparent"
            items={menuItems.map((item) => ({
              ...item,
              label: (
                <div className="flex items-center justify-between">
                  <span>{item.label}</span>
                  {item.badge && item.badge > 0 && (
                    <Badge
                      count={item.badge}
                      size="small"
                      style={{ backgroundColor: "#6366f1" }}
                    />
                  )}
                </div>
              ),
            }))}
            onClick={handleMenuClick}
          />
        </div>

        {/* User Profile */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-100">
          <Dropdown
            menu={{ items: userMenuItems }}
            placement="topRight"
            trigger={["click"]}
          >
            <div className="flex items-center space-x-3 cursor-pointer hover:bg-gray-50 p-2 rounded-lg transition-colors">
              <Avatar size="small" className="bg-indigo-600">
                {user?.first_name?.charAt(0) ||
                  user?.username?.charAt(0) ||
                  "U"}
              </Avatar>
              {!collapsed && (
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-900 truncate">
                    {user?.first_name || "Пользователь"}
                  </div>
                  <div className="text-xs text-gray-500">
                    @{user?.username || "user"}
                  </div>
                </div>
              )}
            </div>
          </Dropdown>
        </div>
      </Sider>

      {/* Mobile Menu */}
      <Modal
        title="Меню"
        visible={mobileMenuVisible}
        onCancel={() => setMobileMenuVisible(false)}
        footer={null}
        className="lg:hidden"
      >
        <Menu
          mode="vertical"
          selectedKeys={[location.pathname]}
          className="border-none"
          items={menuItems}
          onClick={handleMenuClick}
        />
      </Modal>

      <AntLayout className="flex">
        <AntLayout className="flex-1">
          <Header className="!bg-white border-b border-gray-100 !px-4 lg:!px-6 flex items-center justify-between">
            <Button
              type="text"
              icon={<FiMenu />}
              onClick={() => setMobileMenuVisible(true)}
              className="lg:hidden"
            />

            {/* Page Title */}
            <div className="flex-1 justify-between flex items-center">
              <h1 className="text-2xl font-bold text-gray-900 mr-6">
                {getPageTitle()}
              </h1>

              {/* Search Input with Button */}
              <div className="flex-1 max-w-md flex items-center space-x-2">
                <Input
                  placeholder="Поиск по ИНН или QR коду..."
                  prefix={<FiSearch className="text-gray-400" />}
                  className="rounded search"
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  onPressEnter={handleSearch}
                />
                <Button
                  type="primary"
                  icon={<FiSearch />}
                  onClick={handleSearch}
                  loading={searchLoading}
                  className="bg-[#4E38F2] border-none hover:bg-[#4A63D7]"
                >
                  Поиск
                </Button>
              </div>
            </div>
          </Header>

          <Content className="flex-1 p-4 lg:p-6 bg-gray-50 overflow-y-scroll">
            <div className="h-[50vh] w-100">{children}</div>
          </Content>
        </AntLayout>

        <Sider
          width={300}
          className="!bg-gray-50 border-l border-gray-100 hidden xl:block"
          theme="light"
        >
          <div className="p- h-full">
            <Card
              title={
                <div className="flex items-center space-x-2">
                  <FiClock className="text-lg text-indigo-600" />
                  <span className="font-medium">Мои действия</span>
                </div>
              }
              className="shadow-sm h-full"
              bodyStyle={{
                padding: "16px",
                height: "calc(100% - 60px)",
                overflowY: "auto",
              }}
            >
              {renderUserActions()}
            </Card>
          </div>
        </Sider>
      </AntLayout>

      {/* Search Results Modal */}
      <Modal
        title={
          <div className="flex text-lg items-center space-x-2">
            <FiSearch className="text-lg" />
            <span>Результаты поиска: ИНН: {searchValue}</span>
          </div>
        }
        visible={searchModalVisible}
        onCancel={() => setSearchModalVisible(false)}
        footer={null}
        width={800}
      >
        <div className="space-y-3">
          {searchLoading ? (
            <div className="text-center py-8">
              <Spin size="large" />
              <p className="mt-4 text-gray-500">Поиск...</p>
            </div>
          ) : searchResults.length > 0 ? (
            searchResults.map((equipment) => {
              const typeName =
                equipment.type_data?.name ||
                inventoryTypes.find((c) => c.id == equipment.type)?.name ||
                "Неизвестный тип";

              return (
                <Card
                  key={equipment.id}
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  size="small"
                  onClick={() => handleEquipmentDetails(equipment)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <span className="text-indigo-600 font-medium">
                          {equipment.name || equipment.title}
                        </span>
                        <span className="text-gray-500 text-sm">
                          {typeName}
                        </span>
                      </div>
                      <div className="text-sm text-gray-500 flex-wrap">
                        <div className="flex gap-3">
                          <span>ИНН: {equipment.inn}</span>
                          <span
                            className={`px-2 py-1 rounded text-xs ${getStatusColor(
                              equipment.status
                            )}`}
                          >
                            {getStatusText(equipment.status)}
                          </span>
                        </div>
                        <div className="flex ml-0 justify-start gap-3 mt-3">
                          <span className="flex items-center gap-1">
                            <FiMapPin size={20} />
                            <span>
                              {equipment.room_data?.number &&
                              equipment.room_data?.name
                                ? `${equipment.room_data.number} - ${equipment.room_data.name}`
                                : rooms.find((c) => c.id == equipment.room)
                                    ?.name || "Не указано"}
                            </span>
                          </span>
                          <span className="flex gap-1">
                            <FiClock size={20} />
                            {new Date(
                              equipment.created_at
                            ).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                    <button type="link" className="text-indigo-600 font-medium">
                      Подробнее →
                    </button>
                  </div>
                </Card>
              );
            })
          ) : (
            <Empty
              description="Оборудование не найдено"
              image={Empty.PRESENTED_IMAGE_SIMPLE}
            />
          )}
        </div>
      </Modal>

      {/* Equipment Details Modal */}
      <Modal
        visible={detailModalVisible}
        onCancel={() => {
          setDetailModalVisible(false);
          setSelectedEquipment(null);
        }}
        footer={null}
        width={900}
      >
        <h1 className="text-3xl font-semibold mb-4">
          Подробная информация об оборудовании
        </h1>
        {selectedEquipment && (
          <div className="space-y-6">
            {/* Basic Info */}
            <div>
              <h3 className="text-lg font-medium text-indigo-600 my-4">
                {selectedEquipment.name || selectedEquipment.title}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <span className="text-gray-500">ИНН:</span>
                  <span className="ml-2 font-medium">
                    {selectedEquipment.inn}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Тип:</span>
                  <span className="ml-2 font-medium">
                    {selectedEquipment.type_data?.name ||
                      inventoryTypes.find((c) => c.id == selectedEquipment.type)
                        ?.name ||
                      "Неизвестный тип"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Статус:</span>
                  <span
                    className={`ml-2 px-2 py-1 rounded text-sm ${getStatusColor(
                      selectedEquipment.status
                    )}`}
                  >
                    {getStatusText(selectedEquipment.status)}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Активность:</span>
                  <span
                    className={`ml-2 px-2 py-1 rounded text-sm ${
                      selectedEquipment.is_active
                        ? "bg-green-100 text-green-600"
                        : "bg-red-100 text-red-600"
                    }`}
                  >
                    {selectedEquipment.is_active ? "Активно" : "Неактивно"}
                  </span>
                </div>
              </div>
            </div>

            <Divider />

            {/* Description & Location */}
            {selectedEquipment.description && (
              <div className="bg-indigo-50 p-4 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium mb-2">Описание</h4>
                    <p>{selectedEquipment.description}</p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2 flex items-center">
                      <span className="mr-2">
                        <FiMapPin />
                      </span>
                      Местоположение
                    </h4>
                    <p>
                      {selectedEquipment.room_data?.number &&
                      selectedEquipment.room_data?.name
                        ? `${selectedEquipment.room_data.number} - ${selectedEquipment.room_data.name}`
                        : rooms.find((c) => c.id == selectedEquipment.room)
                            ?.name || "Не указано"}
                    </p>
                    {selectedEquipment.room_data?.building_data && (
                      <p className="text-sm text-gray-600 mt-1">
                        Корпус: {selectedEquipment.room_data.building_data.name}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Render Technical Specifications */}
            {renderTechnicalSpecs(selectedEquipment)}

            {/* Contract Information */}
            {selectedEquipment.contract_data && (
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Информация о договоре</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-gray-600">Номер договора:</span>
                    <div className="font-medium">
                      {selectedEquipment.contract_data.number}
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-600">Дата заключения:</span>
                    <div className="font-medium">
                      {new Date(
                        selectedEquipment.contract_data.signed_date
                      ).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Author Information */}
            {selectedEquipment.author && (
              <div className="bg-yellow-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2 flex items-center">
                  <FiUser className="mr-2" />
                  Информация о создании
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-gray-600">Автор:</span>
                    <div className="font-medium">
                      {selectedEquipment.author.first_name}{" "}
                      {selectedEquipment.author.last_name}
                    </div>
                  </div>
                  {selectedEquipment.author.email && (
                    <div>
                      <span className="text-gray-600">Email:</span>
                      <div className="font-medium">
                        {selectedEquipment.author.email}
                      </div>
                    </div>
                  )}
                  {selectedEquipment.author.role && (
                    <div>
                      <span className="text-gray-600">Роль:</span>
                      <div className="font-medium">
                        {selectedEquipment.author.role}
                      </div>
                    </div>
                  )}
                  <div>
                    <span className="text-gray-600">Дата создания:</span>
                    <div className="font-medium">
                      {new Date(
                        selectedEquipment.created_at
                      ).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Equipment Image */}
            {(selectedEquipment.photo || selectedEquipment.image) && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-3 flex items-center">
                  <FiImage className="mr-2" />
                  Фото оборудования
                </h4>
                <img
                  src={selectedEquipment.photo || selectedEquipment.image}
                  alt={selectedEquipment.name}
                  className="max-w-full h-auto rounded-lg shadow-md"
                  style={{ maxHeight: "400px", objectFit: "contain" }}
                />
              </div>
            )}

            {/* QR Code */}
            {selectedEquipment.inn && (
              <div className="bg-purple-50 p-4 rounded-lg text-center">
                <h4 className="font-medium mb-3">QR Код</h4>
                <div className="inline-block p-3 bg-white rounded-lg shadow-sm">
                  <img
                    src={`http://api.qrserver.com/v1/create-qr-code/?data=${selectedEquipment.inn}&size=200x200&bgcolor=FFFFFF&color=000000&format=png`}
                    alt="QR Code"
                    className="w-32 h-32 mx-auto"
                  />
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  Уникальный идентификатор:{" "}
                  {selectedEquipment.uid || selectedEquipment.inn}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </AntLayout>
  );
};

export default Layout;
